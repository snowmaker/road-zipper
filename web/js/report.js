import {BLOCKS} from './road.js';
import {clock,format} from './instruments.js';
import {icon,skyOptions} from './icons.js';
import {wallTrace} from './inspection.js';
import {attachSave} from './scorecard.js';
import {score} from './drive.js';
import {weatherName} from './conditions.js';
import {summary} from './challenges.js';

import {operator,face} from './drivers.js';
import {records,saveResult} from './records.js';

const $=id=>document.getElementById(id);
const percent=n=>Math.round(100*n)+'%';
export function scoreboard(current=-1,archive=null){
  return records().map((r,i)=>{
    const open=archive?.[i]?'<button class="recall" id="rank-'+i+'" data-rank="'+i+'" aria-label="Open shift '+(i+1)+', grade '+r.grade+', '+format(r.points)+' points">'+icon('next')+'</button>':'';
    return '<li class="'+(current===i?'current':'')+'"><span>'+(i+1)+'</span><b>'+r.grade+'</b>'+
      icon(skyOptions[r.weather][0])+'<span>'+skyOptions[r.weather][1]+'</span><time>'+clock(r.seconds)+'</time><b class="total">'+format(r.points)+'</b>'+open+'</li>';
  }).join('');
}
const advice={
  speed:'Release at 6–7 mph. Brake to cool the hinges.',
  line:'Steer in short taps. Slow down to find the blue line.',
  inputs:'Let the wheel settle. Brake to cool the hinges.',
};
export function openReport(q){
  saveResult(q);
  const r=score(q), win=q.result==='complete';
  const ratio=q.clean/Math.max(1,q.placed);
  const panel=$('report'),trip=summary(q),driver=operator(q.driver);
  panel.dataset.operator=driver.id;
  panel.dataset.win=win;
  panel.dataset.live=win&&!q.history?.archive;
  const stat=(label,value,n='')=>'<div><span>'+label+'</span><strong>'+value+'</strong>'+(n?'<small>'+n+'</small>':'')+'</div>';
  $('record').innerHTML=`
    <div class="report-head">
      <div id="report-driver" aria-label="Driver, ${driver.name}">${face(driver.id)}<strong>${driver.name}</strong><span class="crumb">Golden Gate Bridge</span></div>
      <button id="save-report" title="Save this shift report as a PNG" aria-label="Save shift report as a PNG">${icon('download')}Save</button>
    </div>
    <div class="grade-heading"><div><h2 id="report-title">Shift report</h2>
    <p id="lane-result">${win?(q.flipped?'4 lanes southbound · 2 northbound':'Opening the fourth southbound lane…'):'Hinge overload · '+format(q.placed)+' of '+format(BLOCKS)+' blocks'}</p></div>
    <div class="grade" aria-label="Grade ${r.grade}">${r.grade}</div></div>
    ${win?'':'<p class="tip">'+(advice[q.overwork]||advice.inputs)+'</p>'}
    <button class="trace" id="review-wall" ${q.placed?'':'disabled'} title="Inspect the wall you laid">
      <span class="trace-top"><span>Inspect wall ${q.placed?icon('next'):''}</span><b>${q.placed?percent(ratio)+' on line':'No blocks laid'}</b></span>
      ${wallTrace(q)}
    </button>
    <div id="metrics">${stat('Time',clock(q.elapsed))}${stat('Smoothness',percent(r.smoothness))}${stat('Best streak',format(q.longest),'blocks')}${stat('Mirrors',q.donations,q.donations?'−'+format(q.donations*500)+' pts':'')}</div>
    ${trip?'<div id="incidents"><span>'+trip.list+'</span>'+(trip.total?'<b>'+trip.cleared+'/'+trip.total+' cleared</b>':'')+'</div>':''}
    <div class="sum"><div><b>${format(r.points)}</b> pts${weatherName(q)?'<div id="weather-result">'+weatherName(q)+' · +'+format(r.conditions)+' pts</div>':''}</div>${q.history?.best?'<span>'+icon('star')+(q.history.stored?'Personal best':'Session best')+'</span>':''}</div>`;
  attachSave(q,$('save-report'));
  const list=q.history?.archive?'':scoreboard(q.history?.rank);
  $('top-shifts').hidden=!list;
  $('top-shifts').open=false;
  $('ranking').innerHTML=list;
  $('home').textContent=q.history?.archive?'Best shifts':'Main menu';
  $('retry').textContent=win?'Next shift':'Try again';
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;
}
