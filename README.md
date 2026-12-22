# OWASP Verify

A command-line tool to execute OWASP verification.

## Installation

Install the package globally with npm:

```bash
npm install -g owasp-bp
```

## Usage

Run the commands from the root of the React Native project to be assessed:

```bash
owasp-bp verify
owasp-bp automate
owasp-bp documentation
```

`verify` analyzes the supported Android and iOS controls and generates an
auditable PDF report. `automate` applies the supported low- and medium-risk
remediations and reports rules that require manual review, including vulnerable
third-party dependencies.

Use `--platform android`, `--platform ios`, or `--platform all` to limit the
scope, and `--include-dev-dependencies` to include development dependencies in
the vulnerable-library analysis.

Version 1.0.7 uses the thesis Android SDK policy by default. It requires at
least API 35 for `compileSdkVersion` and `targetSdkVersion`, and Build Tools
35.0.0 or later. Use `--android-target-sdk <api>` or
`androidTargetSdkVersion` in `owasp-bp.config.json` to change the policy.

## More Information

For detailed documentation and examples, please refer to the full guide here:  
[OWASP Mobile BP Documentation](https://github.com/jhonccastilloa/owasp-mobile-bp/blob/main/DOCUMENTATION.md)

## Optional Config (`owasp-bp.config.json`)

For iOS projects with multiple plist files, you can force which `Info.plist` must be analyzed/fixed:

```json
{
  "hostname": "api.example.com",
  "iosInfoPlistPath": "ios/MyApp/Info-Production.plist",
  "androidTargetSdkVersion": 35
}
```
