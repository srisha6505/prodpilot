/**
 * Mock data for fields the backend does not yet emit (Phases 3-5):
 *   - Packages panel: package list, inverted-index usage counts, zombies
 *   - Agents panel: session list per project
 *   - Redundancy view: cross-project version skew + dedup savings
 *
 * Every consumer of these mocks should be marked TODO and listed in
 * FRONTEND_BACKEND_WIRING.md so we know what to replace once the backend
 * commands ship.
 */

import type { UIPackage, UISession, UIFile, UICommit } from './types';

export const MOCK_DIFF_ASR = [
  { kind: 'ctx', n: 1, sign: ' ', text: 'import logging' },
  { kind: 'ctx', n: 2, sign: ' ', text: 'from typing import Iterator, Optional' },
  { kind: 'add', n: 3, sign: '+', text: 'from voice_common.metrics import latency_block' },
  { kind: 'del', n: 4, sign: '-', text: '# TODO(m.choi): drop voice_common dep when v2 lands' },
  { kind: 'ctx', n: 5, sign: ' ', text: '' },
  { kind: 'ctx', n: 6, sign: ' ', text: 'class ASR:' },
  { kind: 'ctx', n: 7, sign: ' ', text: '    def __init__(self, model: str = "small"):' },
  { kind: 'del', n: 8, sign: '-', text: '        self.model = whisper.load_model(model)' },
  { kind: 'add', n: 9, sign: '+', text: '        self.model = faster_whisper.WhisperModel(model, compute_type="float16")' },
  { kind: 'ctx', n: 10, sign: ' ', text: '        self.log = logging.getLogger("asr")' },
  { kind: 'ctx', n: 11, sign: ' ', text: '' },
  { kind: 'ctx', n: 12, sign: ' ', text: '    def transcribe(self, pcm: bytes) -> Iterator[str]:' },
  { kind: 'add', n: 13, sign: '+', text: '        with latency_block("asr.transcribe"):' },
  { kind: 'add', n: 14, sign: '+', text: '            segments, _ = self.model.transcribe(pcm, beam_size=5)' },
  { kind: 'add', n: 15, sign: '+', text: '            for seg in segments:' },
  { kind: 'add', n: 16, sign: '+', text: '                yield seg.text' },
  { kind: 'del', n: 17, sign: '-', text: '        for seg in self.model.transcribe(pcm)["segments"]:' },
  { kind: 'del', n: 18, sign: '-', text: '            yield seg["text"]' },
  { kind: 'ctx', n: 19, sign: ' ', text: '' },
  { kind: 'ctx', n: 20, sign: ' ', text: '    def warmup(self):' },
  { kind: 'ctx', n: 21, sign: ' ', text: '        self.log.info("warming up ASR")' },
] as const;

export const MOCK_FILES: UIFile[] = [
  { path: 'src/asr.py',           stat: 'M', adds: 12, dels: 4 },
  { path: 'src/vad.py',           stat: 'M', adds: 3,  dels: 1 },
  { path: 'tests/test_diarize.py',stat: 'A', adds: 84, dels: 0 },
  { path: 'scripts/old_export.py',stat: 'D', adds: 0,  dels: 41 },
  { path: 'notes.md',             stat: '?', adds: 0,  dels: 0 },
];

export const MOCK_COMMITS: UICommit[] = [
  { hash: 'a3f4c5b', subject: 'feat: add diarization fallback when pyannote unavailable', author: 'm.choi',  when: '2h ago' },
  { hash: 'b2e8d1f', subject: 'fix: pin pyannote.audio to 3.1.1 to avoid breaking change', author: 'm.choi',  when: '1d ago' },
  { hash: 'c9a07e2', subject: 'chore: bump torch to 2.5.1 and torchaudio to match',         author: 'r.silva', when: '3d ago' },
  { hash: 'd4128a9', subject: 'refactor: extract VAD inference behind interface',           author: 'm.choi',  when: '4d ago' },
  { hash: 'e7619c3', subject: 'docs: add note on CUDA 12.4 driver mismatch',                author: 'm.choi',  when: '5d ago' },
  { hash: 'f29bb1c', subject: 'feat: streaming transcript writer (jsonl)',                  author: 'r.silva', when: '1w ago' },
  { hash: '8a07d3e', subject: 'fix: handle empty audio chunks gracefully',                  author: 'm.choi',  when: '1w ago' },
];

export const MOCK_PACKAGES: UIPackage[] = [
  { name: 'torch',           ver: '2.5.1',   kind: 'direct',     uses: 14, status: 'used' },
  { name: 'torchaudio',      ver: '2.5.1',   kind: 'direct',     uses: 3,  status: 'used' },
  { name: 'numpy',           ver: '2.1.3',   kind: 'direct',     uses: 41, status: 'used' },
  { name: 'pyannote.audio',  ver: '3.1.1',   kind: 'direct',     uses: 6,  status: 'used' },
  { name: 'faster-whisper',  ver: '1.0.3',   kind: 'direct',     uses: 4,  status: 'used' },
  { name: 'soundfile',       ver: '0.12.1',  kind: 'direct',     uses: 7,  status: 'used' },
  { name: 'pillow',          ver: '10.4.0',  kind: 'transitive', uses: 0,  status: 'unused-tx' },
  { name: 'requests',        ver: '2.32.3',  kind: 'direct',     uses: 0,  status: 'zombie' },
  { name: 'pydantic',        ver: '2.9.2',   kind: 'direct',     uses: 11, status: 'used' },
  { name: 'click',           ver: '8.1.7',   kind: 'direct',     uses: 2,  status: 'used' },
  { name: 'rich',            ver: '13.9.4',  kind: 'direct',     uses: 9,  status: 'used' },
  { name: 'setuptools',      ver: '75.6.0',  kind: 'transitive', uses: 0,  status: 'unused-tx' },
  { name: 'certifi',         ver: '2024.8.30', kind: 'transitive', uses: 1, status: 'used' },
  { name: 'charset-normalizer', ver:'3.4.0', kind: 'transitive', uses: 0,  status: 'unused-tx' },
  { name: 'urllib3',         ver: '2.2.3',   kind: 'transitive', uses: 0,  status: 'unused-tx' },
];

export const MOCK_SESSIONS: UISession[] = [
  { agent: 'Claude', title: 'Refactor ASR wrapper to support batched inference', when: '3d ago' },
  { agent: 'Claude', title: 'Debug diarization output drift on long files',      when: '5d ago' },
  { agent: 'Claude', title: 'Initial setup, install deps, run sanity check',     when: '1w ago' },
  { agent: 'Codex',  title: 'Generate tests for VAD edge cases',                 when: '2w ago' },
];

export interface RedundancyRow {
  name: string;
  versions: string;
  versionCount: number;
  projects: string[];
  projectCount: number;
  disk: string;
  savings: string;
  skew: boolean;
  severity: 'low' | 'med' | 'high';
  detail?: { v: string; projects: string[] }[];
}

export const MOCK_REDUNDANCY: RedundancyRow[] = [
  { name: 'torch',          versions: '2.5.1',    versionCount: 1, projects: ['echonote', 'vbot', 'lighthouse-agent'], projectCount: 3, disk: '7.2 GB',  savings: '—',     skew: false, severity: 'low' },
  { name: 'faster-whisper', versions: '⚠ 2 vers', versionCount: 2, projects: ['echonote', 'vbot'],                     projectCount: 2, disk: '280 MB',  savings: '140 MB',skew: true,  severity: 'high', detail: [{ v:'1.0.3', projects:['echonote'] },{ v:'0.10.0', projects:['vbot'] }] },
  { name: 'numpy',          versions: '2.1.3',    versionCount: 1, projects: ['echonote','vbot','cartographer','lighthouse-agent','corkboard'], projectCount: 5, disk: '410 MB', savings: '—', skew: false, severity: 'low' },
  { name: 'pyannote.audio', versions: '⚠ 3 vers', versionCount: 3, projects: ['echonote', 'vbot', 'lighthouse-agent'], projectCount: 3, disk: '1.1 GB',  savings: '720 MB',skew: true,  severity: 'high', detail: [{ v:'3.1.1', projects:['echonote'] },{ v:'2.1.1', projects:['vbot'] },{ v:'3.0.0', projects:['lighthouse-agent'] }] },
  { name: 'pydantic',       versions: '⚠ 2 vers', versionCount: 2, projects: ['echonote', 'vbot', 'cartographer'],     projectCount: 3, disk: '38 MB',   savings: '12 MB', skew: true,  severity: 'med',  detail: [{ v:'2.9.2', projects:['echonote','vbot'] },{ v:'1.10.13', projects:['cartographer'] }] },
  { name: 'requests',       versions: '2.32.3',   versionCount: 1, projects: ['echonote','vbot','mossbank'],            projectCount: 3, disk: '4 MB',    savings: '—',     skew: false, severity: 'low' },
  { name: 'click',          versions: '8.1.7',    versionCount: 1, projects: ['echonote','vbot','lighthouse-agent'],    projectCount: 3, disk: '2 MB',    savings: '—',     skew: false, severity: 'low' },
  { name: 'pillow',         versions: '10.4.0',   versionCount: 1, projects: ['echonote','cartographer'],               projectCount: 2, disk: '52 MB',   savings: '—',     skew: false, severity: 'low' },
  { name: 'rich',           versions: '⚠ 2 vers', versionCount: 2, projects: ['echonote','vbot','pebble-cli'],          projectCount: 3, disk: '18 MB',   savings: '7 MB',  skew: true,  severity: 'med',  detail: [{ v:'13.9.4', projects:['echonote','vbot'] },{ v:'13.4.2', projects:['pebble-cli'] }] },
  { name: 'tokenizers',     versions: '0.20.3',   versionCount: 1, projects: ['echonote','vbot'],                       projectCount: 2, disk: '142 MB',  savings: '—',     skew: false, severity: 'low' },
];
