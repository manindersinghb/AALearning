$ErrorActionPreference = 'Stop'
$audioRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\assets\audio'))
$projectRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
if (-not $audioRoot.StartsWith($projectRoot + [System.IO.Path]::DirectorySeparatorChar)) { throw 'Audio path escapes project' }
New-Item -ItemType Directory -Force -Path $audioRoot | Out-Null
$lines = [ordered]@{
  apple='Apple'; sun='Sun'; cat='Cat'; ball='Ball'; tree='Tree'; bird='Bird'; fish='Fish'; book='Book'; moon='Moon'; flower='Flower';
  hello='Hello, friend!'; please='Please and thank you.'; 'red-apple'='I see a red apple.'; 'my-turn'='It is my turn.'; help='Can you help me?';
  welcome='Hello, little explorer! I am Pip. Shall we discover something wonderful today? Choose words, numbers, or a story. You can go at your own pace.';
  'count-prompt'='Let us count together! Tap each strawberry, then choose the matching number.';
  encouragement='Lovely exploring! Every little step helps you grow.';
  'story-0'='Pip found a tiny seed in the garden. Hello, little seed, said Pip. Let us find a cozy spot for you.';
  'story-1'='Pip tucked the seed into the soft soil. The soil felt dry. Every little seed needs a drink, said Pip.';
  'story-2'='The warm sun peeked out. Pip waited patiently. Under the soil, a little root began to grow.';
  'story-3'='One morning, a green shoot appeared. Then a beautiful flower opened. Little steps can grow into wonderful things, smiled Pip.';
  'story-question-0'='Where can the seed grow? In the soil, or in a shoe?';
  'story-question-1'='What shall we give the seed? A little water, or a little hat?';
  'story-question-2'='What warms the garden? The moon, or the sun?';
  'story-question-3'='What did our seed become? A flower, or a ball?';
  'recap-apple'='Which picture shows an apple?';
  'recap-count'='How many strawberries can you see?'
}
$numberNames = @('One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten')
$lines['use-apple']='I see an apple. Say an apple. We use an before a vowel sound.'
$lines['use-sun']='The sun is bright. We usually say the sun when we mean the sun in our sky.'
$lines['use-cat']='The cat is sleeping. One cat is sleeping. Two cats are sleeping.'
$lines['use-ball']='May I play with the ball, please? Ask this when you would like a turn. A kind question gives the other person a chance to answer.'
$lines['use-tree']='There is one tree. There are two trees. Use is with one tree, and are with two trees.'
$lines['use-bird']='The bird is singing. Is singing tells us what the bird is doing now.'
$lines['use-fish']='I see one fish. I see two fish. Fish is a common word for both one fish and more than one fish.'
$lines['use-book']='One book. Two books. Add an s to book when you mean more than one.'
$lines['use-moon']='I can see the moon. I can see is a way to tell someone what you notice.'
$lines['use-flower']='The flower is yellow. Yellow is a describing word. It tells us about the flower.'
$lines['use-hello']='Hello, friend! Say hello when you arrive or meet someone. When you leave, try goodbye.'
$lines['use-please']='May I have a turn, please? Thank you! Use please to make a kind request, and thank you after someone helps. Instead of give me that, try may I have a turn, please?'
$lines['use-red-apple']='I see a red apple. Both a red apple and the apple is red describe the color of the apple.'
$lines['use-my-turn']='It is my turn. Say this when it is your agreed turn in a game. If someone is still playing, try can I have a turn next?'
$lines['use-help']='Can you help me, please? Ask this when something is tricky and you need a little help. It is always okay to ask a trusted grown-up for help.'
for ($numberIndex=0; $numberIndex -lt 10; $numberIndex++) { $lines['count-' + ($numberIndex+1)] = $numberNames[$numberIndex] }
$voice = New-Object -ComObject SAPI.SpVoice
$voices = $voice.GetVoices()
$chosen = $null
for ($voiceIndex=0; $voiceIndex -lt $voices.Count; $voiceIndex++) {
  $candidate = $voices.Item($voiceIndex)
  if ($candidate.GetDescription() -eq 'Microsoft Zira Desktop - English (United States)') { $chosen=$candidate; break }
}
if ($null -eq $chosen) { throw 'The documented US English Zira voice is not installed.' }
$voice.Voice = $chosen
$voice.Rate = -2
$voice.Volume = 100
try {
  foreach ($item in $lines.GetEnumerator()) {
    $destination = Join-Path $audioRoot ($item.Key + '.wav')
    $stream = New-Object -ComObject SAPI.SpFileStream
    try {
      $stream.Format.Type = 22
      $stream.Open($destination, 3, $false)
      $voice.AudioOutputStream = $stream
      [void]$voice.Speak($item.Value)
      $stream.Close()
    } finally { [void][Runtime.InteropServices.Marshal]::ReleaseComObject($stream) }
  }
} finally { [void][Runtime.InteropServices.Marshal]::ReleaseComObject($voice) }
Write-Output ('Generated ' + $lines.Count + ' local US English reference clips in ' + $audioRoot)
