param(
    [string]$DbName = "kidnova",
    [string]$PgUser = "postgres",
    [string]$PgHost = "localhost",
    [int]$PgPort = 5432
)

Write-Host "=== KIDNOVA PostgreSQL Setup ===" -ForegroundColor Cyan

$envFile = Join-Path $PSScriptRoot "..\.env"
if (-not (Test-Path $envFile)) {
    Copy-Item (Join-Path $PSScriptRoot "..\.env.example") $envFile
    Write-Host "Created backend\.env from .env.example. Please set DATABASE_URL password and keys in backend\.env." -ForegroundColor Yellow
}

if (-not $env:PGPASSWORD) {
    $securePwd = Read-Host "Enter PostgreSQL password for user '$PgUser'" -AsSecureString
    $BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePwd)
    $env:PGPASSWORD = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)
}

$exists = psql -h $PgHost -p $PgPort -U $PgUser -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '$DbName';"
if ($LASTEXITCODE -ne 0) {
    Write-Error "Failed to connect to PostgreSQL at ${PgHost}:${PgPort}."
    exit 1
}

if ($exists -ne "1") {
    psql -h $PgHost -p $PgPort -U $PgUser -d postgres -c "CREATE DATABASE $DbName;"
    if ($LASTEXITCODE -ne 0) { exit 1 }
    Write-Host "Created database '$DbName'." -ForegroundColor Green
} else {
    Write-Host "Database '$DbName' already exists." -ForegroundColor Green
}

Write-Host "Initializing tables and simulation seed data..." -ForegroundColor Cyan
python -m app.db.init_db
if ($LASTEXITCODE -eq 0) {
    Write-Host "Setup complete!" -ForegroundColor Green
} else {
    Write-Error "Schema initialization failed."
    exit 1
}
