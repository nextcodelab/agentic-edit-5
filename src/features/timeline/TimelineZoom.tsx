import { Button, Input } from '../../components/ui';
interface TimelineZoomProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  t: (key: string) => string;
}

/** Controls timeline magnification without changing the edit or playhead. */
export function TimelineZoom({value,onChange,min=0.25,max=128,step=0.25,t}:TimelineZoomProps) {
  const clamp=(n:number)=>Math.max(min,Math.min(max,n));
  const wheel=t(navigator.platform.includes('Mac')?'Cmd or Option + wheel':'Ctrl or Alt + wheel');
  return <div className="timeline-zoom" role="group" aria-label={t('Timeline zoom')}>
    <Button type="button" aria-label={t('Zoom out')} aria-keyshortcuts="-" title={t('Zoom out')+' (− · '+wheel+')'}
      disabled={value<=min} onClick={()=>onChange(clamp(value / 2 ** step))}>−</Button>
    <Input type="range" min={Math.log2(min)} max={Math.log2(max)} step={step} value={Math.log2(clamp(value))}
      aria-label={t('Timeline zoom')} aria-valuetext={Math.round(value*100)+'%'}
      onChange={e=>onChange(clamp(2 ** Number(e.target.value)))}/>
    <Button type="button" aria-label={t('Zoom in')} aria-keyshortcuts="+ =" title={t('Zoom in')+' (+ / = · '+wheel+')'}
      disabled={value>=max} onClick={()=>onChange(clamp(value * 2 ** step))}>+</Button>
    <output>{Math.round(value*100)}%</output>
  </div>;
}
