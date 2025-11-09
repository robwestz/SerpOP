# Test Prompts for Chat B Sandbox

## Purpose
This directory contains test prompts that can be copied directly into Chat B to validate deliveries in a sandbox environment.

## Usage
1. After each major delivery, a test prompt file is created here
2. Copy the content of the test prompt file
3. Paste into Chat B
4. Follow the test instructions
5. Report results back

## Test Prompt Template

Each test prompt should include:
- **Context**: What was built
- **Files to Test**: List of all files
- **Test Instructions**: Step-by-step validation
- **Expected Results**: What should pass
- **Known Limitations**: Current constraints
- **Success Criteria**: Definition of done

## Available Test Prompts

- `test_api_controllers_session4.md` - 8 REST API Controllers (284 endpoints, 5,238 LOC)

## Quick Start for Chat B

Simply copy the entire content of any test prompt file and paste it into Chat B with the instruction:

```
Please execute the tests described in this prompt and report the results.
```

---

**Note**: These prompts are automatically generated after each major delivery completion.
