# python
#!/usr/bin/env python3
"""
Safe project creator: extracts files from `seo_instructions.md` markers and creates files
with sanitized, truncated paths to avoid "path too long" on Windows.
"""
import re
import os
import sys
from pathlib import Path
import unicodedata

MAX_SEGMENT_LEN = 100
MAX_TOTAL_LEN = 230  # leave room for base path and Windows limits


def extract_code_blocks(instruction_file: str):
    text = Path(instruction_file).read_text(encoding="utf-8")
    # Match sections: '=== PATH: some/path.ext ===' then content until next '=== PATH:' or EOF
    pattern = r'=== PATH: (.*?) ===\s*(.*?)(?=\n=== PATH: |\Z)'
    matches = re.findall(pattern, text, flags=re.DOTALL | re.IGNORECASE)
    files = {}
    for filepath_raw, content in matches:
        filepath = filepath_raw.strip()
        # Remove leading language markers like: python"""  or ```python
        content = re.sub(r'^\s*\w+\s*```', '', content, flags=re.IGNORECASE)
        content = re.sub(r'^\s*\w+"""', '', content, flags=re.IGNORECASE)
        # Remove common trailing fences
        content = re.sub(r'```$', '', content, flags=re.IGNORECASE).strip()
        content = re.sub(r'"""$', '', content, flags=re.IGNORECASE).strip()
        files[filepath] = content.strip('\n') + '\n'
    return files


def sanitize_segment(segment: str) -> str:
    # Normalize and remove problematic characters
    seg = unicodedata.normalize("NFKD", segment)
    seg = seg.encode("ascii", "ignore").decode("ascii")  # drop diacritics
    # Replace invalid filesystem chars with underscore
    seg = re.sub(r'[<>:"/\\|?*\x00-\x1f]', '_', seg)
    seg = seg.replace(' ', '_')
    # Trim repeated underscores
    seg = re.sub(r'_+', '_', seg).strip('_')
    if len(seg) > MAX_SEGMENT_LEN:
        seg = seg[:MAX_SEGMENT_LEN]
    return seg or "file"


def safe_relative_path(raw_path: str, index: int):
    # Normalize separators and strip leading/trailing dots/spaces
    raw = raw_path.strip().strip('. ').replace('\\', '/')
    parts = [p for p in raw.split('/') if p and p not in ('.', '..')]
    if not parts:
        return Path(f"file_{index}.txt")
    sanitized_parts = []
    for p in parts:
        sanitized_parts.append(sanitize_segment(p))
    rel = Path(*sanitized_parts)
    # Ensure total length limit by truncating filename if needed
    full_len = len(str(rel))
    if full_len > MAX_TOTAL_LEN:
        # truncate last segment (filename)
        *dirs, last = sanitized_parts
        last = last[: max(10, MAX_TOTAL_LEN - sum(len(d) + 1 for d in dirs))]
        if not last:
            last = f"file_{index}.txt"
        rel = Path(*dirs, last)
    return rel


def create_project_from_blocks(files_dict, base_dir="seo-analyst-app"):
    base_path = Path(base_dir).resolve()
    base_path.mkdir(parents=True, exist_ok=True)
    created = 0
    errors = 0
    for i, (raw_path, content) in enumerate(files_dict.items(), start=1):
        try:
            rel = safe_relative_path(raw_path, i)
            full_path = base_path / rel
            # Ensure parent dirs exist and create file
            try:
                full_path.parent.mkdir(parents=True, exist_ok=True)
            except Exception:
                # If mkdir fails (still path issues), fallback to base dir
                fallback = base_path / f"file_{i}{full_path.suffix or '.txt'}"
                full_path = fallback
                full_path.parent.mkdir(parents=True, exist_ok=True)
            # Write file
            full_path.write_text(content, encoding="utf-8")
            created += 1
            print(f"Created {full_path}")
        except Exception as e:
            errors += 1
            print(f"ERROR creating file for '{raw_path}': {e}")
    return created, errors


def main():
    candidates = ["seo_instructions.md", "seo_instructions.txt", "claude_output.md", "claude_output.txt"]
    instruction_file = None
    for c in candidates:
        if Path(c).exists():
            instruction_file = c
            break
    if not instruction_file:
        print("No instruction file found. Place `seo_instructions.md` in the script directory.")
        sys.exit(1)
    print(f"Found instruction file: {instruction_file}")
    files = extract_code_blocks(instruction_file)
    if not files:
        print("No code blocks found in the instruction file.")
        sys.exit(1)
    created, errors = create_project_from_blocks(files, base_dir="seo-analyst-app")
    print(f"\nDone. Created: {created} files. Errors: {errors}")


if __name__ == "__main__":
    main()
