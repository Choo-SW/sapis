# 단순화된 응답 구조 테스트

Write-Host "`n=== 1. 단순 Echo 테스트 ===" -ForegroundColor Cyan
$body1 = @{
    functionName = 'STFC_CONNECTION'
    parameters = @{
        REQUTEXT = '한글 테스트'
    }
} | ConvertTo-Json

$response1 = Invoke-RestMethod -Uri 'http://localhost:3000/api/rfc/call' `
    -Method Post `
    -Body $body1 `
    -ContentType 'application/json; charset=utf-8'

Write-Host "응답 구조:" -ForegroundColor Yellow
$response1.result | ConvertTo-Json -Depth 3

Write-Host "`n직접 필드 접근:" -ForegroundColor Green
Write-Host "  ECHOTEXT: $($response1.result.data.ECHOTEXT)" -ForegroundColor White
Write-Host "  RESPTEXT: $($response1.result.data.RESPTEXT)" -ForegroundColor White

Write-Host "`n`n=== 2. 테이블 포함 테스트 ===" -ForegroundColor Cyan
$body2 = @{
    functionName = 'RFC_FUNCTION_SEARCH'
    parameters = @{
        FUNCNAME = 'STFC*'
    }
} | ConvertTo-Json

$response2 = Invoke-RestMethod -Uri 'http://localhost:3000/api/rfc/call' `
    -Method Post `
    -Body $body2 `
    -ContentType 'application/json; charset=utf-8'

Write-Host "응답 구조:" -ForegroundColor Yellow
Write-Host "  최상위 키: $($response2.result.data.PSObject.Properties.Name -join ', ')" -ForegroundColor White

# 테이블 찾기
$tableKey = $response2.result.data.PSObject.Properties.Name | Where-Object { 
    $response2.result.data.$_ -is [PSCustomObject] -and 
    $response2.result.data.$_.rows 
} | Select-Object -First 1

if ($tableKey) {
    $table = $response2.result.data.$tableKey
    Write-Host "`n테이블: $tableKey" -ForegroundColor Green
    Write-Host "  컬럼 수: $($table.columns.Count)" -ForegroundColor White
    Write-Host "  행 수: $($table.rows.Count)" -ForegroundColor White
    
    if ($table.columns) {
        Write-Host "`n  컬럼 정보 (처음 3개):" -ForegroundColor Cyan
        $table.columns | Select-Object -First 3 | ForEach-Object {
            Write-Host "    - $($_.name): $($_.type) (길이=$($_.length))" -ForegroundColor Gray
        }
    }
    
    if ($table.rows -and $table.rows.Count -gt 0) {
        Write-Host "`n  첫 번째 행:" -ForegroundColor Cyan
        $table.rows[0] | ConvertTo-Json -Depth 2
    }
}

Write-Host "`n✅ 테스트 완료!" -ForegroundColor Green
