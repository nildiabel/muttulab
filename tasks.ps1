# Equivalent de make per a Windows:  .\tasks.ps1 dev
param([ValidateSet('setup', 'dev', 'api', 'mobile', 'tunel', 'test', 'lint', 'reset')][string]$ordre = 'dev')
npm run $ordre
exit $LASTEXITCODE
