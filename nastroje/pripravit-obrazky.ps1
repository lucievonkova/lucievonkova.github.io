# Pripravi rychle WebP kopie fotek (media/male) a obrazky pro sdileni (media/sdileni).
# Dela jen to, co chybi. Originaly v media/ nemeni. Prevod dela Microsoft Edge na pozadi.
# Spusteni z korene webu:
#   powershell -NoProfile -ExecutionPolicy Bypass -File nastroje\pripravit-obrazky.ps1
# Znovu vse: pridat -Vse
param([switch]$Vse, [int]$Kvalita = 86)
$ErrorActionPreference = 'Stop'
$koren = Split-Path $PSScriptRoot -Parent
$u8 = New-Object Text.UTF8Encoding($false)
$tmp = Join-Path ([IO.Path]::GetTempPath()) ('obrazky-' + [guid]::NewGuid().ToString('N'))
$null = New-Item -ItemType Directory -Force $tmp, "$koren\media\male", "$koren\media\sdileni"
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
Add-Type -AssemblyName System.Drawing

function Read-Utf8($p) { [IO.File]::ReadAllText($p, $u8) }
# Edge si vystup jeste chvili drzi otevreny, proto cteni sdilene a s cekanim na konec stranky
function Read-Shared($p) {
  for ($i = 0; $i -lt 60; $i++) {
    $fs = New-Object IO.FileStream($p, 'Open', 'Read', 'ReadWrite,Delete'); $sr = New-Object IO.StreamReader($fs, $u8)
    $x = $sr.ReadToEnd(); $sr.Dispose()
    if ($x -match '</html>\s*$') { return $x }
    Start-Sleep -Milliseconds 250
  }
  return $x
}
function Convert-ToB64($p) { [Convert]::ToBase64String([IO.File]::ReadAllBytes($p)) }
# Otevre stranku v Edge a ulozi obrazky, ktere vytvorila (<i data-f="nazev">base64</i>)
function Invoke-Page($html, $cil) {
  for ($pokus = 1; $pokus -le 3; $pokus++) {
    $id = [guid]::NewGuid().ToString('N')
    [IO.File]::WriteAllText("$tmp\$id.html", $html, $u8)
    $a = "--headless=new --disable-gpu --no-first-run --user-data-dir=`"$tmp\profil-$id`" --virtual-time-budget=20000 --dump-dom `"file:///$($tmp.Replace('\','/'))/$id.html`""
    $pr = Start-Process $edge $a -PassThru -WindowStyle Hidden -RedirectStandardOutput "$tmp\$id.txt" -RedirectStandardError "$tmp\$id.err"
    if (-not $pr.WaitForExit(25000)) { try { $pr.Kill() } catch {}; continue }
    $n = 0
    foreach ($m in [regex]::Matches((Read-Shared "$tmp\$id.txt"), '<i data-f="([^"]+)">data:image/(webp|jpeg);base64,([^<]+)</i>')) {
      [IO.File]::WriteAllBytes((Join-Path $cil $m.Groups[1].Value), [Convert]::FromBase64String($m.Groups[3].Value)); $n++
    }
    if ($n) { return $n }
  }
  return 0
}

# --- Fotky (po ctyrech najednou) ---
$prace = @()
foreach ($f in Get-ChildItem "$koren\_photos\foto-*.md") {
  $t = Read-Utf8 $f.FullName
  if ($t -match '(?m)^published:\s*false' -or $t -notmatch '(?m)^image:\s*"?/media/(foto-\d+)\.jpg') { continue }
  $n = $matches[1]; $src = "$koren\media\$n.jpg"
  $im = [Drawing.Image]::FromFile($src); $w = $im.Width; $im.Dispose()
  $sirky = @(480, 960 | Where-Object { $_ -lt $w }) + $w
  $chybi = @($sirky | Where-Object { $Vse -or -not (Test-Path "$koren\media\male\$n-$_.webp") })
  $prace += [pscustomobject]@{ n = $n; w = $w; src = $src; md = $f.FullName; sirky = $sirky; chybi = $chybi }
}
$dodelat = @($prace | Where-Object { $_.chybi.Count })
$js = '<!doctype html><meta charset="utf-8"><body><script>function p(im){im.dataset.w.split(",").forEach(function(w){w=+w;var c=document.createElement("canvas");c.width=w;c.height=Math.round(im.naturalHeight*w/im.naturalWidth);var x=c.getContext("2d");x.imageSmoothingQuality="high";x.drawImage(im,0,0,c.width,c.height);var i=document.createElement("i");i.setAttribute("data-f",im.dataset.n+"-"+w+".webp");i.textContent=c.toDataURL("image/webp",' + ($Kvalita / 100).ToString([Globalization.CultureInfo]::InvariantCulture) + ');document.body.appendChild(i)});im.removeAttribute("src")}</script>'
for ($k = 0; $k -lt $dodelat.Count; $k += 4) {
  $cast = @($dodelat[$k..([Math]::Min($k + 3, $dodelat.Count - 1))])
  $html = $js + (($cast | ForEach-Object { '<img data-n="' + $_.n + '" data-w="' + ($_.chybi -join ',') + '" onload="if(this.src)p(this)" src="data:image/jpeg;base64,' + (Convert-ToB64 $_.src) + '">' }) -join '')
  Write-Output "$($cast.n -join ', '): $(Invoke-Page $html "$koren\media\male") kopii"
}
# Pole "sirka" u fotky = kopie jsou hotove a web je smi pouzit
foreach ($x in $prace) {
  if (@($x.sirky | Where-Object { -not (Test-Path "$koren\media\male\$($x.n)-$_.webp") }).Count) { Write-Output "CHYBI KOPIE: $($x.n)"; continue }
  $t = Read-Utf8 $x.md
  if ($t -notmatch '(?m)^sirka:') { $w = $x.w; [IO.File]::WriteAllText($x.md, ([regex]'(?m)^pomer:.*$').Replace($t, { param($m) $m.Value.TrimEnd("`r") + "`nsirka: $w" }, 1), $u8) }
}
# --- Obrazky pro sdileni ---
$font = '<!doctype html><meta charset="utf-8"><style>@font-face{font-family:L;src:url(data:font/woff;base64,' + (Convert-ToB64 "$koren\assets\fonts\lora-400.woff") + ')}@font-face{font-family:I;src:url(data:font/woff;base64,' + (Convert-ToB64 "$koren\assets\fonts\inter-400.woff") + ')}</style><body><script>function out(c,f){var i=document.createElement("i");i.setAttribute("data-f",f);i.textContent=c.toDataURL("image/jpeg",.88);document.body.appendChild(i)}function plocha(){var c=document.createElement("canvas");c.width=1200;c.height=630;var x=c.getContext("2d");x.fillStyle="#524f3a";x.fillRect(0,0,1200,630);return c}</script>'
$basne = @()
foreach ($f in Get-ChildItem "$koren\_poems\*.md") {
  $t = Read-Utf8 $f.FullName
  if ($t -match '(?m)^published:\s*false' -or $t -notmatch '(?m)^title:\s*"?(.*?)"?\s*$') { continue }
  if ($Vse -or -not (Test-Path "$koren\media\sdileni\$($f.BaseName).jpg")) { $basne += @{ f = "$($f.BaseName).jpg"; t = $matches[1] } }
}
if ($basne.Count) {
  $json = ConvertTo-Json @($basne) -Compress
  $js = @'
<script>
var B=__DATA__;
Promise.all([document.fonts.load('80px L','aěščřž'),document.fonts.load('22px I','aěščřž')]).then(function(){
  B.forEach(function(b){
    var c=plocha(),x=c.getContext('2d'),s=92,r;
    do{ s-=4; x.font=s+'px L'; r=[]; var l='';
      b.t.split(' ').forEach(function(w){var n=l?l+' '+w:w; if(l&&x.measureText(n).width>960){r.push(l);l=w}else l=n}); r.push(l);
    }while(r.length>3&&s>48);
    var lh=s*1.2,y=300-(r.length-1)*lh/2;
    x.fillStyle='#f3b397'; x.textBaseline='middle';
    r.forEach(function(t,i){x.fillText(t,120,y+i*lh)});
    x.fillStyle='#706c54'; x.fillRect(120,520,960,1);
    x.fillStyle='#f4eee0'; x.font='28px L'; x.fillText('Lucie Brozman Vonková',120,558);
    out(c,b.f);
  });
});
</script>
'@
  $ok = Invoke-Page ($font + $js.Replace('__DATA__', $json)) "$koren\media\sdileni"
  Write-Output "nahledy basni: $ok z $($basne.Count)"
}
# Uvodni dvojice (skupina z _data/web.yml) - cele fotky na tmavem podkladu
if ($Vse -or -not (Test-Path "$koren\media\sdileni\uvod.jpg")) {
  $null = (Read-Utf8 "$koren\_data\web.yml") -match '(?m)^uvod_skupina:\s*"([^"]+)"'; $sk = $matches[1]
  $fot = foreach ($f in Get-ChildItem "$koren\_photos\foto-*.md") { $t = Read-Utf8 $f.FullName; if ($t -match "(?m)^skupina:\s*`"$sk`"" -and $t -match '(?m)^poradi:\s*(\d+)') { [pscustomobject]@{ p = [int]$matches[1]; n = $f.BaseName } } }
  $img = ($fot | Sort-Object p | ForEach-Object { '<img src="data:image/jpeg;base64,' + (Convert-ToB64 "$koren\media\$($_.n).jpg") + '">' }) -join ''
  $js = '<script>window.onload=function(){var I=[].slice.call(document.images),c=plocha(),x=c.getContext("2d"),s=0;x.imageSmoothingQuality="high";I.forEach(function(i){s+=i.naturalWidth/i.naturalHeight});var h=Math.min(550,(1120-14*(I.length-1))/s),X=(1200-s*h-14*(I.length-1))/2;I.forEach(function(i){var w=h*i.naturalWidth/i.naturalHeight;x.drawImage(i,X,(630-h)/2,w,h);X+=w+14});out(c,"uvod.jpg");I.forEach(function(i){i.remove()})}</script>'
  $ok = Invoke-Page ($font + $img + $js) "$koren\media\sdileni"
  Write-Output "uvodni nahled: $ok"
}
Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
