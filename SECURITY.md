# Security Policy

## Supported version
This is a personal static hub site. The supported version is the latest code on the `main` branch and the currently deployed GitHub Pages build.

## Reporting a vulnerability
Please do **not** open a public issue for a suspected security vulnerability.

Use one of these private/contact channels:
- Email: `wardana.dwi.mulia@gmail.com` (public contact email listed in the portfolio repository/source)
- Portfolio contact page: <https://natsumeaoii.github.io/portfolio/#contact>

Include:
- A clear description of the issue
- Affected file/path/URL
- Reproduction steps or proof of concept
- Impact assessment

## Response expectations
No formal SLA is defined in this repository. Best-effort response only. [ASSUMED]

## Disclosure
Please allow reasonable time for investigation and remediation before public disclosure.

## Security notes (observed)
- Static site; no backend code in repo.
- Weather widget makes client-side requests to third-party public APIs.
- GitHub Actions workflows use `GITHUB_TOKEN` and publish to `gh-pages`.
