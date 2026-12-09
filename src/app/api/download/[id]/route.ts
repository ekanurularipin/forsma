import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  const { data: tunnel, error } = await supabaseAdmin
    .from('school_tunnels')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !tunnel) {
    return new NextResponse('Data tidak ditemukan', { status: 404 });
  }

  const rootDomain = (process.env.ROOT_DOMAIN || 'forsma.dpdns.org').trim();
  const certBase64 = (process.env.CLOUDFLARE_CERT_BASE64 || '').trim();
  const fullDomain = `${tunnel.subdomain}.${rootDomain}`;
  const tunnelName = `forsma-${tunnel.subdomain}`;

    const shortcutPsScript = `
    $ws = New-Object -ComObject WScript.Shell
    $userStartup = [Environment]::GetFolderPath('Startup')
    $s1 = $ws.CreateShortcut("$userStartup\\ForsmaGateway.lnk")
    $s1.TargetPath = 'C:\\Windows\\System32\\conhost.exe'
    $s1.Arguments = '--headless "C:\\forsma-gateway\\cloudflared.exe" tunnel --config "C:\\forsma-gateway\\config.yml" run'
    $s1.WorkingDirectory = 'C:\\forsma-gateway'
    $s1.WindowStyle = 7
    $s1.Save()
    $s2 = $ws.CreateShortcut("$userStartup\\ForsmaAgent.lnk")
    $s2.TargetPath = 'C:\\Windows\\System32\\conhost.exe'
    $s2.Arguments = '--headless "C:\\forsma-gateway\\erapor-agent.exe"'
    $s2.WorkingDirectory = 'C:\\forsma-gateway'
    $s2.WindowStyle = 7
    $s2.Save()
    Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' -Name 'ForsmaGateway' -Value 'C:\\Windows\\System32\\conhost.exe --headless "C:\\forsma-gateway\\cloudflared.exe" tunnel --config "C:\\forsma-gateway\\config.yml" run' -Force
    Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' -Name 'ForsmaAgent' -Value 'C:\\Windows\\System32\\conhost.exe --headless "C:\\forsma-gateway\\erapor-agent.exe"' -Force
  `;
  const shortcutPsBase64 = Buffer.from(shortcutPsScript, 'utf16le').toString('base64');




  const cfDownloadUrl =
    'https://github.com' +
    '/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe';

  const agentDownloadUrl =
    'https://github.com' +
    '/ekanurularipin/forsma/releases/download/v1.0.0/erapor-agent.exe';

  const authLines = certBase64
    ? [
        'echo [3/6] Memasang sertifikat otorisasi domain otomatis (Tanpa login browser)...',
        'if not exist "%USERPROFILE%\\.cloudflared" mkdir "%USERPROFILE%\\.cloudflared"',
        `C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe -NoProfile -Command "[IO.File]::WriteAllBytes('C:\\forsma-gateway\\cert.pem', [Convert]::FromBase64String('${certBase64}')); Copy-Item 'C:\\forsma-gateway\\cert.pem' '%USERPROFILE%\\.cloudflared\\cert.pem' -Force"`,
      ]
    : [
        'echo [3/6] Otorisasi domain (Browser terbuka, silakan pilih ' + rootDomain + ')...',
        '"C:\\forsma-gateway\\cloudflared.exe" tunnel login',
        'if errorlevel 1 goto LOGIN_FAILED',
      ];

  const lines = [
    '@echo off',
    'set "PATH=C:\\Windows\\System32;C:\\Windows;C:\\Windows\\System32\\Wbem;C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\;%PATH%"',
    'title Installer Gateway e-Rapor - ' + tunnel.school_name,
    'color 0A',
    'echo ========================================================',
    'echo   KHUSUS ANGGOTA FORSMA MANGKUBUMI',
    'echo   FORSMA GATEWAY E-RAPOR - ' + tunnel.school_name,
    'echo   Link Akses: https://' + fullDomain,
    'echo ========================================================',
    'echo.',
    'echo [1/6] Menyiapkan folder sistem C:\\forsma-gateway...',
    'if not exist "C:\\forsma-gateway" mkdir "C:\\forsma-gateway"',
    'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe -NoProfile -Command "Add-MpPreference -ExclusionPath \'C:\\forsma-gateway\' -ErrorAction SilentlyContinue" >nul 2>&1',
    'cd /d "C:\\forsma-gateway"',
    'echo.',
    'echo [2/6] Memeriksa dan mengunduh engine Cloudflare Tunnel (~35 MB)...',
    'if exist "C:\\forsma-gateway\\cloudflared.exe" goto CHECK_SIZE',
    'goto DO_DOWNLOAD',
    '',
    ':CHECK_SIZE',
    'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe -NoProfile -Command "if ((Get-Item \'C:\\forsma-gateway\\cloudflared.exe\').Length -lt 20000000) { Remove-Item \'C:\\forsma-gateway\\cloudflared.exe\' -Force }"',
    'if exist "C:\\forsma-gateway\\cloudflared.exe" goto STEP_AUTH',
    '',
    ':DO_DOWNLOAD',
    'echo Antosan Sakedap, nuju ngadownload heula server Cloudflare... SABAR YA BOSS',
    'C:\\Windows\\System32\\curl.exe -L --progress-bar -o "C:\\forsma-gateway\\cloudflared.exe" "' + cfDownloadUrl + '"',
    'if not exist "C:\\forsma-gateway\\cloudflared.exe" (',
    '  C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; (New-Object System.Net.WebClient).DownloadFile(\'' + cfDownloadUrl + '\', \'C:\\forsma-gateway\\cloudflared.exe\')"',
    ')',
    'if not exist "C:\\forsma-gateway\\cloudflared.exe" goto DOWNLOAD_FAILED',
    '',
    ':STEP_AUTH',
    'echo.',
    ...authLines,
    '',
    'echo.',
    'echo [4/6] Menyesuaikan baseURL e-Rapor lokal secara otomatis (dengan backup)...',
    `C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe -NoProfile -Command "$targetUrl = 'https://' + '${tunnel.subdomain}' + '.' + '${rootDomain}' + '/'; $paths = @('C:\\newappraporsd2025\\wwwroot\\app\\Config\\App.php', 'D:\\newappraporsd2025\\wwwroot\\app\\Config\\App.php', 'C:\\eRaporSD\\wwwroot\\app\\Config\\App.php', 'D:\\eRaporSD\\wwwroot\\app\\Config\\App.php'); foreach ($p in $paths) { if (Test-Path $p) { if (-not (Test-Path ($p + '.bak'))) { Copy-Item $p ($p + '.bak') }; $c = [IO.File]::ReadAllText($p) -replace '(?m)^(\\s*)public string \\$baseURL = [^;]+;', ('$1public string $baseURL = ''' + $targetUrl + ''';'); [IO.File]::WriteAllText($p, $c, (New-Object System.Text.UTF8Encoding $false)) } }"`,
    '',
    'echo.',
    'echo [5/6] Memasang engine Sinkronisasi Alamat Siswa (erapor-agent.exe)...',
    'C:\\Windows\\System32\\taskkill.exe /F /IM erapor-agent.exe >nul 2>&1',
    'if exist "C:\\forsma-gateway\\erapor-agent.exe" goto CHECK_AGENT_SIZE',
    'goto DO_DOWNLOAD_AGENT',
    '',
    ':CHECK_AGENT_SIZE',
    'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe -NoProfile -Command "if ((Get-Item \'C:\\forsma-gateway\\erapor-agent.exe\').Length -lt 50000000) { Remove-Item \'C:\\forsma-gateway\\erapor-agent.exe\' -Force }"',
    'if exist "C:\\forsma-gateway\\erapor-agent.exe" goto SETUP_AGENT_DB',
    '',
    ':DO_DOWNLOAD_AGENT',
    'echo Mengunduh erapor-agent.exe (~80 MB)...',
    'C:\\Windows\\System32\\curl.exe -L --progress-bar -o "C:\\forsma-gateway\\erapor-agent.exe" "' + agentDownloadUrl + '"',
    'if not exist "C:\\forsma-gateway\\erapor-agent.exe" (',
    '  C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; (New-Object System.Net.WebClient).DownloadFile(\'' + agentDownloadUrl + '\', \'C:\\forsma-gateway\\erapor-agent.exe\')"',
    ')',
    '',
    ':SETUP_AGENT_DB',
    'set "PG_BIN=C:\\newappraporsd2025\\pgsql\\bin"',
    'set "PG_DATA=C:\\newappraporsd2025\\dbapp"',
    'set "HBA_FILE=%PG_DATA%\\pg_hba.conf"',
    'if exist "%HBA_FILE%" (',
    '  copy /Y "%HBA_FILE%" "%HBA_FILE%.bak" >nul',
    '  echo host all all 127.0.0.1/32 trust > "%HBA_FILE%"',
    '  "%PG_BIN%\\pg_ctl.exe" reload -D "%PG_DATA%" >nul 2>&1',
    '  timeout /t 2 /nobreak >nul',
    '  "%PG_BIN%\\psql.exe" -h 127.0.0.1 -p 55577 -U postgres -d db_neweraporsd -c "DO $$ BEGIN IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = \'agent_kecamatan\') THEN CREATE USER agent_kecamatan WITH SUPERUSER PASSWORD \'erapor_kecamatan_2025\'; END IF; END $$;" >nul 2>&1',
    '  move /Y "%HBA_FILE%.bak" "%HBA_FILE%" >nul',
    '  "%PG_BIN%\\pg_ctl.exe" reload -D "%PG_DATA%" >nul 2>&1',
    ')',
    'start "" C:\\Windows\\System32\\conhost.exe --headless "C:\\forsma-gateway\\erapor-agent.exe"',
    '',
    'echo.',
    'echo [6/6] Menghubungkan subdomain ' + fullDomain + ' dan mengaktifkan otomatis saat startup...',
    'C:\\Windows\\System32\\taskkill.exe /F /IM cloudflared.exe >nul 2>&1',
    'del /F /Q "%APPDATA%\\Microsoft\\Windows\\Start Menu\\Programs\\Startup\\ForsmaGateway.vbs" >nul 2>&1',
    'del /F /Q "C:\\ProgramData\\Microsoft\\Windows\\Start Menu\\Programs\\Startup\\ForsmaTunnel.lnk" >nul 2>&1',
    'del /F /Q "C:\\forsma-gateway\\run-hidden.vbs" >nul 2>&1',
    'C:\\Windows\\System32\\reg.exe delete "HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run" /v "ForsmaGateway" /f >nul 2>&1',
    'C:\\Windows\\System32\\schtasks.exe /Delete /TN "ForsmaGatewayTunnel" /F >nul 2>&1',
    'C:\\Windows\\System32\\schtasks.exe /Delete /TN "ForsmaGatewayTunnelLogon" /F >nul 2>&1',
    '"C:\\forsma-gateway\\cloudflared.exe" service uninstall >nul 2>&1',
    'del /F /Q "C:\\forsma-gateway\\*.json" >nul 2>&1',
    'del /F /Q "%USERPROFILE%\\.cloudflared\\*.json" >nul 2>&1',
    '"C:\\forsma-gateway\\cloudflared.exe" --origincert "C:\\forsma-gateway\\cert.pem" tunnel cleanup ' + tunnelName + ' >nul 2>&1',
    '"C:\\forsma-gateway\\cloudflared.exe" --origincert "C:\\forsma-gateway\\cert.pem" tunnel delete -f ' + tunnelName + ' >nul 2>&1',
    '"C:\\forsma-gateway\\cloudflared.exe" --origincert "C:\\forsma-gateway\\cert.pem" tunnel create --credentials-file "C:\\forsma-gateway\\creds.json" ' + tunnelName,
    '"C:\\forsma-gateway\\cloudflared.exe" --origincert "C:\\forsma-gateway\\cert.pem" tunnel route dns -f ' + tunnelName + ' ' + fullDomain,
    '(',
    'echo tunnel: ' + tunnelName,
    'echo credentials-file: C:\\forsma-gateway\\creds.json',
    'echo origincert: C:\\forsma-gateway\\cert.pem',
    'echo retries: 0',
    'echo ingress:',
    'echo   - hostname: ' + fullDomain,
    'echo     service: http://127.0.0.1:' + tunnel.local_port,
    'echo     originRequest:',
    'echo       httpHostHeader: localhost:' + tunnel.local_port,
    'echo   - service: http_status:404',
    ') > "C:\\forsma-gateway\\config.yml"',
    `C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe -NoProfile -EncodedCommand ${shortcutPsBase64}`,
    'C:\\Windows\\System32\\reg.exe add "HKLM\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Power" /v HiberbootEnabled /t REG_DWORD /d 0 /f >nul 2>&1',
    'start "" C:\\Windows\\System32\\conhost.exe --headless "C:\\forsma-gateway\\cloudflared.exe" tunnel --config "C:\\forsma-gateway\\config.yml" run',
    'C:\\Windows\\System32\\powercfg.exe /change standby-timeout-ac 0 >nul 2>&1',

    'echo.',
    'echo ========================================================',
    'echo   INSTALASI SELESAI 100%%!',
    'echo   Link permanen e-Rapor sekolah Anda:',
    'echo   https://' + fullDomain,
    'echo ========================================================',
    'C:\\Windows\\System32\\runas.exe /trustlevel:0x20000 "C:\\Windows\\System32\\cmd.exe /c start https://www.instagram.com/ekanurularipin/" >nul 2>&1',
    'echo Tekan tombol apa saja untuk menutup jendela ini...',
    'pause >nul',
    'exit /b 0',
    '',
    ':DOWNLOAD_FAILED',
    'color 0C',
    'echo.',
    'echo [GAGAL] Koneksi internet terputus saat mengunduh cloudflared.exe.',
    'echo Pastikan internet aktif lalu klik kanan file ini - Run as administrator.',
    'pause',
    'exit /b 1',
    '',
    ':LOGIN_FAILED',
    'color 0C',
    'echo.',
    'echo [GAGAL] Otorisasi domain gagal atau file cloudflared.exe korup.',
    'del /F /Q "C:\\forsma-gateway\\cloudflared.exe" >nul 2>&1',
    'pause',
    'exit /b 1',
  ];

  const batContent = lines.join('\r\n') + '\r\n';

  return new NextResponse(batContent, {
    headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="install-${tunnel.subdomain}.bat"`,
    },
  });
}
