#!/usr/bin/env python3
"""
Smart SEO Analyst App creator - uses code blocks from instruction file.
Place this script in same directory as the markdown/text file containing all code.
"""

import os
import re
from pathlib import Path


def extract_code_blocks(instruction_file):
    """Extract code blocks from the instruction file."""
    with open(instruction_file, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Pattern to match: === PATH: filename === followed by ```language ... ```
    pattern = r'=== PATH: (.*?) ===\s*```(?:python|kotlin|yaml|sql|txt|xml|markdown|bash)?\s*(.*?)```'
    
    matches = re.findall(pattern, content, re.DOTALL)
    
    files = {}
    for filepath, code in matches:
        filepath = filepath.strip()
        code = code.strip()
        files[filepath] = code
        
    return files


def create_project_from_blocks(files_dict, base_dir="seo-analyst-app"):
    """Create project structure and files from extracted code blocks."""
    base_path = Path(base_dir)
    
    print(f"Creating project in {base_dir}/")
    
    created_files = 0
    created_dirs = set()
    
    for filepath, content in files_dict.items():
        # Skip non-project files
        if filepath in ['create_complete_seo_project.py', 'setup_project.sh']:
            continue
            
        full_path = base_path / filepath
        
        # Create parent directories
        full_path.parent.mkdir(parents=True, exist_ok=True)
        created_dirs.add(str(full_path.parent))
        
        # Write file
        print(f"Creating {filepath}")
        full_path.write_text(content + '\n', encoding='utf-8')
        created_files += 1
    
    # Create empty directories that might not have files
    for empty_dir in ['outputs', 'inputs']:
        (base_path / empty_dir).mkdir(exist_ok=True)
        
    return created_files, len(created_dirs)


def main():
    """Main function to create the project."""
    print("SEO Analyst App - Smart Project Creator")
    print("=" * 50)
    
    # Look for instruction file
    instruction_files = [
        "seo_instructions.md",
        "seo_instructions.txt", 
        "claude_output.md",
        "claude_output.txt"
    ]
    
    instruction_file = None
    for filename in instruction_files:
        if Path(filename).exists():
            instruction_file = filename
            break
    
    if not instruction_file:
        print("\nERROR: No instruction file found!")
        print("\nPlease save all the code blocks from Claude in one of these files:")
        for f in instruction_files:
            print(f"  - {f}")
        print("\nThen run this script again.")
        return
    
    print(f"\nFound instruction file: {instruction_file}")
    print("Extracting code blocks...")
    
    # Extract all code blocks
    files = extract_code_blocks(instruction_file)
    
    if not files:
        print("ERROR: No code blocks found in instruction file!")
        return
    
    print(f"Found {len(files)} files to create")
    
    # Create the project
    created_files, created_dirs = create_project_from_blocks(files)
    
    print(f"\nProject created successfully!")
    print(f"   - Created {created_files} files")
    print(f"   - Created {created_dirs} directories")
    
    print("\nNext steps:")
    print("1. cd seo-analyst-app")
    print("2. python -m venv venv")
    print("3. activate the venv (Windows: venv\\Scripts\\activate)")
    print("4. pip install -r requirements.txt")
    print("5. python -m pytest tests/  # Run tests")
    print("6. python app/api.py  # Start API")
    
    print("\nOr use Taskfile commands:")
    print("   task setup")
    print("   task init-db")
    print("   task api")


if __name__ == "__main__":
    main()
