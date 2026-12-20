import { Button, Progress, Select } from '../../components/ui';
import {useEffect,useRef,useState} from 'react';
import type {Project,VideoExportOptions} from '../../shared/types';

interface Props {
  project: Pick<Project,'name'|'width'|'height'|'fps'>;
  progress: number|null;
  onExport: (options: VideoExportOptions) => Promise<string|null>;
  onCancel: () => Promise<void>;
  onClose: () => void;
  t: (key:string) => string;
}

export function VideoExportDialog({project,progress,onExport,onCancel,onClose,t}:Props) {
  const dialog=useRef<HTMLDialogElement>(null);
  const [shortSide,setShortSide]=useState<VideoExportOptions['shortSide']>();
  const [fps,setFps]=useState<number>();
  const [quality,setQuality]=useState<NonNullable<VideoExportOptions['quality']>>('balanced');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  useEffect(()=>{dialog.current?.showModal();},[]);
  const run=async()=>{
    setBusy(true);
    setError('');
    try {
      if(await onExport({shortSide,fps,quality}))onClose();
    } catch(error) {
      const message=String(error instanceof Error?error.message:error);
      if(!message.includes('Export cancelled'))setError(message);
    } finally {
      setBusy(false);
    }
  };
  return <dialog ref={dialog} className="tool-dialog video-export-dialog" aria-labelledby="video-export-title"
    onCancel={event=>{event.preventDefault();if(!busy)onClose();}}>
    <form onSubmit={event=>{event.preventDefault();if(!busy)void run();}}>
      <header className="video-export-header">
        <div className="video-export-title">
          <h2 id="video-export-title">{t('Export video')}</h2>
          <p>{project.name}</p>
        </div>
        <span className="video-export-format">MP4 · H.264</span>
      </header>
      <fieldset disabled={busy}>
        <label>{t('Resolution')}
          <Select value={shortSide??''} onChange={event=>setShortSide((Number(event.target.value)||undefined) as VideoExportOptions['shortSide'])}>
            <option value="">{t('Match sequence')} · {project.width} × {project.height}</option>
            {[480,720,1080,2160].map(side=><option value={side} key={side}>{side}p</option>)}
          </Select>
        </label>
        <label>{t('Frame rate')}
          <Select value={fps??''} onChange={event=>setFps(Number(event.target.value)||undefined)}>
            <option value="">{t('Match sequence')} · {project.fps} fps</option>
            {[24,25,30,50,60].map(rate=><option value={rate} key={rate}>{rate} fps</option>)}
          </Select>
        </label>
        <label>{t('Quality')}
          <Select value={quality} onChange={event=>setQuality(event.target.value as typeof quality)}>
            <option value="compact">{t('Smaller file')}</option>
            <option value="balanced">{t('Balanced')}</option>
            <option value="high">{t('High quality')}</option>
          </Select>
        </label>
      </fieldset>
      {busy&&<div className="video-export-progress" role="status">
        <Progress aria-label={t('Export progress')} max={100} value={progress??undefined}/>
        <span>{progress===null?t('Choose output file'):`${progress}%`}</span>
      </div>}
      {error&&<p role="alert">{error}</p>}
      <footer className="video-export-actions">
        <Button type="button" icon="Cancel" disabled={busy&&progress===null} onClick={()=>{
          if(!busy){onClose();return;}
          void onCancel().catch(error=>setError(String(error)));
        }}>{t('Cancel')}</Button>
        <Button type="submit" variant="primary" icon="Export" disabled={busy}>{t('Export')}</Button>
      </footer>
    </form>
  </dialog>;
}
