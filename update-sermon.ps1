# 맑은샘교회 홈페이지: 목사님 유튜브의 최근 설교 두 편으로 영상 카드를 바꿉니다.
# 그냥 실행: 새 영상이 있는지 보고, 사진을 받고, 바꿀 줄을 알려 줍니다(홈페이지 파일은 그대로).
# -Apply: 확인하고 바로 홈페이지 파일까지 바꿉니다(진짜 웹사이트에서 자동으로 쓰는 방식).
# -Done: 홈페이지에 올린 뒤에 실행하면 컴퓨터 안의 파일도 똑같이 맞춥니다.
param([switch]$Done,[switch]$Apply)
$ErrorActionPreference='Stop'; [Console]::OutputEncoding=[Text.Encoding]::UTF8
[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
$d=$PSScriptRoot; $u=New-Object Text.UTF8Encoding($false); $next="$d/sermon-next.json"
$lines=[IO.File]::ReadAllLines("$d/index.html",$u) | Where-Object { $_.StartsWith('const V=[') }
if(@($lines).Count -ne 1){ throw 'index.html: const V line not found exactly once' }
$old=@($lines)[0]
if($Done){
  $n=[IO.File]::ReadAllText($next,$u) | ConvertFrom-Json
  if($n.old -ne $old){ throw 'index.html changed since the check' }
  foreach($f in 'index.html','edit.html'){ if(-not (Test-Path "$d/$f")){continue}; $t=[IO.File]::ReadAllText("$d/$f",$u); if($t.Split([string[]]@($n.old),'None').Count -ne 2){throw "$f mismatch"}; [IO.File]::WriteAllText("$d/$f",$t.Replace($n.old,$n.new),$u) }
  Remove-Item $next; 'SAVED'; return
}
$wc=New-Object Net.WebClient; $wc.Encoding=[Text.Encoding]::UTF8
[xml]$x=$wc.DownloadString('https://www.youtube.com/feeds/videos.xml?channel_id=UCLCPIkly8FhrPKJkDvBXnXg')
$v=@(); foreach($e in ($x.feed.entry | Sort-Object { [datetime]$_.published } -Descending)){
  $m=[regex]::Match([string]$e.title,'^\s*(\d{4})-(\d{1,2})-(\d{1,2})\s+([\s\S]+)$')
  if(-not $m.Success -or $e.videoId -notmatch '^[\w-]{11}$'){ continue }
  $day=Get-Date -Year $m.Groups[1].Value -Month $m.Groups[2].Value -Day $m.Groups[3].Value
  $name=([regex]::Replace($m.Groups[4].Value,'[<>"`\\&$]','') -replace '\s+',' ').Trim()
  $when="$($day.Year)년 $($day.Month)월 $($day.Day)일"
  if($day.Month -eq 12 -and $day.Day -eq 31){ $when+=' 신년예배' } elseif($day.DayOfWeek -eq 'Sunday'){ $when+=' 주일예배' } elseif($day.DayOfWeek -eq 'Friday' -and $name -notmatch '예배'){ $when+=' 금요예배' }
  $v+=[pscustomobject]@{id=$e.videoId;name=$name;when=$when}; if($v.Count -eq 2){ break }
}
if($v.Count -ne 2){ throw 'fewer than two dated sermons in the feed' }
if($old.Contains($v[0].id) -and $old.Contains($v[1].id)){ 'NOCHANGE'; return }
$o=@(); $files=@(); foreach($c in $v){
  $k=[regex]::Match($old,'id:"'+[regex]::Escape($c.id)+'",img:"([^"]+)"')
  if($k.Success){ $img=$k.Groups[1].Value } else {
    $img="sermon-$($c.id).jpg"; $ok=$false
    foreach($q in 'maxresdefault','hq720'){ try{ $wc.DownloadFile("https://i.ytimg.com/vi/$($c.id)/$q.jpg","$d/$img"); $ok=$true; break }catch{} }
    if(-not $ok){ throw "no wide thumbnail yet for $($c.id)" }; $files+="$d/$img"
  }
  $o+='{id:"'+$c.id+'",img:"'+$img+'",name:"'+$c.name+'",when:"'+$c.when+'"}'
}
$new='const V=['+($o -join ',')+'];'
if($Apply){ $f="$d/index.html"; $t=[IO.File]::ReadAllText($f,$u); [IO.File]::WriteAllText($f,$t.Replace($old,$new),$u); 'UPDATED'; $new; return }
[IO.File]::WriteAllText($next,([pscustomobject]@{old=$old;new=$new}|ConvertTo-Json),$u)
'CHANGED'; 'OLD_TEXT:'; $old; 'NEW_TEXT:'; $new; 'IMAGES:'; $files