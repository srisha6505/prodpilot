use crate::error::{AppError, AppResult};
use crate::types::AgentSession;
use chrono::{DateTime, Utc};
use serde::Deserialize;
use std::path::{Path, PathBuf};

/// Encode an absolute filesystem path to the directory name Claude uses under
/// `~/.claude/projects/`. Replaces every `/` with `-`, keeping the leading
/// dash, e.g. `/home/code/Production/foo` → `-home-code-Production-foo`.
pub fn encode_path(abs: &Path) -> String {
    abs.to_string_lossy().replace('/', "-")
}

fn projects_dir() -> AppResult<PathBuf> {
    let home = dirs::home_dir()
        .ok_or_else(|| AppError::Config("no home dir".into()))?;
    Ok(home.join(".claude").join("projects"))
}

#[derive(Deserialize)]
struct LineProbe<'a> {
    #[serde(rename = "type")]
    kind: Option<&'a str>,
    timestamp: Option<String>,
}

/// Extract a human-readable title from a session by looking at every line and
/// picking, in priority order: an explicit `ai-title`, otherwise the first
/// user-typed text content, otherwise the session id.
fn extract_title(content: &str, session_id: &str) -> String {
    let mut first_user: Option<String> = None;
    for raw in content.lines() {
        if raw.is_empty() { continue; }
        let v: serde_json::Value = match serde_json::from_str(raw) {
            Ok(v) => v,
            Err(_) => continue,
        };
        let kind = v.get("type").and_then(|x| x.as_str()).unwrap_or("");
        if kind == "ai-title" {
            if let Some(t) = v.get("title").and_then(|x| x.as_str()) {
                return truncate(t, 120);
            }
        }
        if kind == "user" && first_user.is_none() {
            // message.content can be a string or an array of content blocks.
            if let Some(msg) = v.get("message") {
                if let Some(s) = msg.get("content").and_then(|x| x.as_str()) {
                    first_user = Some(clean_user_text(s));
                } else if let Some(arr) = msg.get("content").and_then(|x| x.as_array()) {
                    for blk in arr {
                        if let Some(t) = blk.get("text").and_then(|x| x.as_str()) {
                            first_user = Some(clean_user_text(t));
                            break;
                        }
                    }
                }
            }
        }
    }
    first_user
        .map(|s| truncate(&s, 120))
        .unwrap_or_else(|| format!("Session {}", &session_id[..session_id.len().min(8)]))
}

fn clean_user_text(s: &str) -> String {
    // Strip the noisy <local-command-*> wrappers Claude Code emits.
    let mut out = String::with_capacity(s.len());
    let mut in_tag = false;
    for ch in s.chars() {
        if ch == '<' { in_tag = true; continue; }
        if ch == '>' { in_tag = false; continue; }
        if in_tag { continue; }
        out.push(ch);
    }
    out.split_whitespace().collect::<Vec<_>>().join(" ").trim().to_string()
}

fn truncate(s: &str, n: usize) -> String {
    if s.chars().count() <= n { return s.to_string(); }
    s.chars().take(n.saturating_sub(1)).collect::<String>() + "…"
}

/// Quick first-/last-timestamp scan + message count.
fn timeline_scan(content: &str) -> (Option<DateTime<Utc>>, Option<DateTime<Utc>>, u32) {
    let mut first: Option<DateTime<Utc>> = None;
    let mut last: Option<DateTime<Utc>> = None;
    let mut count: u32 = 0;
    for raw in content.lines() {
        if raw.is_empty() { continue; }
        // Use the LineProbe zero-copy probe to avoid full parse cost where possible.
        if let Ok(p) = serde_json::from_str::<LineProbe>(raw) {
            if let Some(ts) = p.timestamp.as_deref() {
                if let Ok(t) = DateTime::parse_from_rfc3339(ts) {
                    let t = t.with_timezone(&Utc);
                    if first.is_none() || t < first.unwrap() { first = Some(t); }
                    if last.is_none()  || t > last.unwrap()  { last  = Some(t); }
                }
            }
            if matches!(p.kind, Some("user") | Some("assistant")) {
                count += 1;
            }
        }
    }
    (first, last, count)
}

/// List every conversation under `~/.claude/projects/<encoded>/*.jsonl`.
pub fn list_sessions(project_path: &Path) -> AppResult<Vec<AgentSession>> {
    let encoded = encode_path(project_path);
    let dir = projects_dir()?.join(&encoded);
    if !dir.is_dir() {
        return Ok(Vec::new());
    }
    let mut out = Vec::new();
    for entry in std::fs::read_dir(&dir)? {
        let entry = match entry { Ok(e) => e, Err(_) => continue };
        let path = entry.path();
        if path.extension().and_then(|e| e.to_str()) != Some("jsonl") {
            continue;
        }
        let session_id = path
            .file_stem()
            .and_then(|n| n.to_str())
            .unwrap_or("?")
            .to_string();
        let content = match std::fs::read_to_string(&path) {
            Ok(s) => s,
            Err(_) => continue,
        };
        let title = extract_title(&content, &session_id);
        let (started_at, last_activity_at, message_count) = timeline_scan(&content);
        out.push(AgentSession {
            agent: "Claude".into(),
            session_id,
            title,
            started_at,
            last_activity_at,
            message_count,
        });
    }
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn encode_roundtrip() {
        assert_eq!(
            encode_path(Path::new("/home/code/Production/echonote")),
            "-home-code-Production-echonote"
        );
    }

    #[test]
    fn clean_strips_tags() {
        let s = "<command-name>/voice</command-name>do the thing";
        assert_eq!(clean_user_text(s), "/voicedo the thing");
    }

    #[test]
    fn truncate_keeps_short() {
        assert_eq!(truncate("hello", 10), "hello");
        assert_eq!(truncate("hello world", 5), "hell…");
    }
}
