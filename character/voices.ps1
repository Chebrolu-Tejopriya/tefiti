# Run with Windows PowerShell using the desktop voices.
Add-Type -AssemblyName System.Speech
Add-Type -ReferencedAssemblies System.Speech -TypeDefinition @'
using System;
using System.Speech.Synthesis;
using System.Collections.Generic;
public static class GuideVoice {
 public static string Render(string path,string voice,string line,int rate){
  var cues=new List<string>();
  using(var synth=new SpeechSynthesizer()){
   synth.SelectVoice("Microsoft "+voice+" Desktop");
   synth.Rate=rate;
   synth.VisemeReached+=(s,e)=>cues.Add("["+(int)e.AudioPosition.TotalMilliseconds+","+e.Viseme+"]");
   synth.SetOutputToWaveFile(path);
   synth.Speak(line);
   synth.SetOutputToNull();
  }
  if(cues.Count==0)throw new Exception("Missing mouth cues");
  return "["+String.Join(",",cues)+"]";
 }
}
'@
$lines=[regex]::Matches((Get-Content -Raw "$PSScriptRoot/../voyage.ts"),"line:'([^']+)'")
$cues=foreach($i in 0..2){
 $voice=if($i -eq 0){'Zira'}else{'David'}
 [GuideVoice]::Render("$PSScriptRoot/line$i.wav",$voice,$lines[$i].Groups[1].Value,(@(-2,0,-1)[$i]))
}
# Keep the desktop fallback timing paired with the desktop WAVs.
$source="const raw=["+($cues -join ",")+"]`nexport const cues=raw.map(line=>line.map(([at,id])=>[at*16000/22050,id]))"
Set-Content -Encoding ascii -Path "$PSScriptRoot/cues.ts" -Value $source
