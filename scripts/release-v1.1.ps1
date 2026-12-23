# Chạy script này từ thư mục gốc D:\DunaVJU\DTDM\ngoal để commit, gắn tag v1.1 và push lên GitHub.
$ErrorActionPreference = "Stop"

git add .gitignore README.md docker-compose.yml deploy/Caddyfile docs/architecture.html docs/architecture.png docs/test-results.md docs/evidence/ docs/presentation.html docs/video-demo-script.md docs/bao-cao-ngoal-final.md infra/ scripts/load-test.ts scripts/release-v1.1.ps1
git status -s
git commit -m "chore: sync Azure docs, add Caddyfile, Terraform IaC, load test, slides, report, and evidence"
git tag -a v1.1 -m "Release v1.1: Azure live docs, Caddyfile, Terraform IaC, load test, slides & evidence"
git push origin main
git push origin v1.1
Write-Host "Done! Released v1.1 to origin." -ForegroundColor Green
