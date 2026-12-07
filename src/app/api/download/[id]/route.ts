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

  const cfDownloadUrl =
    'https://github.com' +
    '/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe';

  const authLines = certBase64
    ? [
        'echo [3/5] Memasang sertifikat otorisasi domain otomatis (Tanpa login browser)...',
        'if not exist "%USERPROFILE%\\.cloudflared" mkdir "%USERPROFILE%\\.cloudflared"',
        `C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe -NoProfile -Command "[IO.File]::WriteAllBytes('%USERPROFILE%\\.cloudflared\\cert.pem', [Convert]::FromBase64String('${certBase64}'))"`,
      ]
    : [
        'echo [3/5] Otorisasi domain (Browser terbuka, silakan pilih ' + rootDomain + ')...',
        '"C:\\forsma-gateway\\cloudflared.exe" tunnel login',
        'if errorlevel 1 goto LOGIN_FAILED',
      ];

  const lines = [
    '@echo off',
    'set "PATH=C:\\Windows\\System32;C:\\Windows;C:\\Windows\\System32\\Wbem;C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\;%PATH%"',
    'title Installer Gateway e-Rapor - ' + tunnel.school_name,
    'color 0A',
    'echo ========================================================',
    'echo   KHUSU ANGGOTA FORSMA MANGKUBUMI',
    'echo   FORSMA GATEWAY E-RAPOR - ' + tunnel.school_name,
    'echo   Link Akses: https://' + fullDomain,
    'echo ========================================================',
    'echo.',
    'echo [1/5] Menyiapkan folder sistem C:\\forsma-gateway...',
    'if not exist "C:\\forsma-gateway" mkdir "C:\\forsma-gateway"',
    'cd /d "C:\\forsma-gateway"',
    'echo.',
    'echo [2/5] Memeriksa dan mengunduh engine Cloudflare Tunnel (~35 MB)...',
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
    'echo [4/5] Menyesuaikan baseURL e-Rapor lokal secara otomatis (dengan backup)...',
    `C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe -NoProfile -Command "$targetUrl = 'https://' + '${tunnel.subdomain}' + '.' + '${rootDomain}' + '/'; $paths = @('C:\\newappraporsd2025\\wwwroot\\app\\Config\\App.php', 'D:\\newappraporsd2025\\wwwroot\\app\\Config\\App.php', 'C:\\eRaporSD\\wwwroot\\app\\Config\\App.php', 'D:\\eRaporSD\\wwwroot\\app\\Config\\App.php'); foreach ($p in $paths) { if (Test-Path $p) { if (-not (Test-Path ($p + '.bak'))) { Copy-Item $p ($p + '.bak') }; $c = [IO.File]::ReadAllText($p) -replace 'public string \\$baseURL = [^;]+;', ('public string $baseURL = ''' + $targetUrl + ''';'); [IO.File]::WriteAllText($p, $c, (New-Object System.Text.UTF8Encoding $false)) } }"`,

    '',
    'echo.',
    'echo [5/5] Menghubungkan subdomain ' + fullDomain + ' dan mengaktifkan layanan 24 jam...',
    'C:\\Windows\\System32\\taskkill.exe /F /IM cloudflared.exe >nul 2>&1',
    '"C:\\forsma-gateway\\cloudflared.exe" service uninstall >nul 2>&1',
    'del /F /Q "%USERPROFILE%\\.cloudflared\\*.json" >nul 2>&1',
    '"C:\\forsma-gateway\\cloudflared.exe" tunnel cleanup ' + tunnelName + ' >nul 2>&1',
    '"C:\\forsma-gateway\\cloudflared.exe" tunnel delete -f ' + tunnelName + ' >nul 2>&1',
    '"C:\\forsma-gateway\\cloudflared.exe" tunnel create ' + tunnelName,
    '"C:\\forsma-gateway\\cloudflared.exe" tunnel route dns -f ' + tunnelName + ' ' + fullDomain,
    'copy /B /Y "%USERPROFILE%\\.cloudflared\\*.json" "C:\\forsma-gateway\\creds.json" >nul',
    'copy /B /Y "%USERPROFILE%\\.cloudflared\\cert.pem" "C:\\forsma-gateway\\cert.pem" >nul',
    '(',
    'echo tunnel: ' + tunnelName,
    'echo credentials-file: C:\\forsma-gateway\\creds.json',
    'echo ingress:',
    'echo   - hostname: ' + fullDomain,
    'echo     service: http://127.0.0.1:' + tunnel.local_port,
    'echo     originRequest:',
    'echo       httpHostHeader: localhost:' + tunnel.local_port,
    'echo   - service: http_status:404',
    ') > "C:\\forsma-gateway\\config.yml"',
    '(',
    'echo @echo off',
    'echo "C:\\forsma-gateway\\cloudflared.exe" tunnel --origincert "C:\\forsma-gateway\\cert.pem" --config "C:\\forsma-gateway\\config.yml" run',
    ') > "C:\\forsma-gateway\\start-tunnel.bat"',
    'C:\\Windows\\System32\\schtasks.exe /Create /TN "ForsmaGatewayTunnel" /TR "C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe -NoProfile -WindowStyle Hidden -Command \\"Start-Process -FilePath \'C:\\forsma-gateway\\start-tunnel.bat\' -WindowStyle Hidden\\"" /SC ONSTART /RU SYSTEM /RL HIGHEST /F >nul 2>&1',
    'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe -NoProfile -WindowStyle Hidden -Command "Start-Process -FilePath \'C:\\forsma-gateway\\start-tunnel.bat\' -WindowStyle Hidden"',
    'C:\\Windows\\System32\\powercfg.exe /change standby-timeout-ac 0 >nul 2>&1',

    'echo.',
    'echo ========================================================',
    'echo   INSTALASI SELESAI 100%%!',
    'echo   Link permanen e-Rapor sekolah Anda:',
    'echo   https://' + fullDomain,
    'echo ========================================================',
    'echo Tekan tombol apa saja untuk menutup jendela ini...',
    'pause >nul',
    'start "" "https://www.instagram.com/ekanurularipin/"',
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
