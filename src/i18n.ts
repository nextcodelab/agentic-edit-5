import {useCallback} from 'react';
export type Locale='en'|'es'|'tl';
const es:Record<string,string>={
 'Animation preset':'Preajuste de animación','Rise (HyperFrames)':'Ascenso (HyperFrames)','Entrance duration (frames)':'Duración de entrada (fotogramas)','Rise distance (%)':'Distancia de ascenso (%)','Caption background':'Fondo de subtítulos',
 'Control style':'Estilo de controles','Compact':'Compacto','Material':'Material',
 'Export video':'Exportar vídeo','Resolution':'Resolución','Match sequence':'Igual que la secuencia','Frame rate':'Fotogramas por segundo','Quality':'Calidad','Smaller file':'Archivo más pequeño','Balanced':'Equilibrada','High quality':'Alta calidad','Export progress':'Progreso de exportación','Choose output file':'Elige el archivo de destino','Exported':'Exportado',
 'Dev':'Desarrollo','Development commands':'Comandos de desarrollo','Reload app':'Recargar aplicación','Open Developer Tools':'Abrir herramientas de desarrollo',
 'Ctrl or Alt + wheel':'Ctrl o Alt + rueda','Cmd or Option + wheel':'Cmd u Opción + rueda',
 'Extract Audio':'Extraer audio',
 'LOCAL STUDIO':'ESTUDIO LOCAL','New':'Nuevo','Open':'Abrir','Save':'Guardar','Save as':'Guardar como','Undo':'Deshacer','Redo':'Rehacer','Tools':'Herramientas','Export':'Exportar','Theme':'Tema','Language':'Idioma','Assistant':'Asistente','Close':'Cerrar','Minimize':'Minimizar','Maximize':'Maximizar',
 'Media shelf':'Biblioteca','Import':'Importar','Import videos from your computer to begin.':'Importa videos de tu equipo para comenzar.','Add to timeline':'Añadir a la línea de tiempo','Place as supporting footage at playhead':'Añadir video de apoyo en el cabezal','Add audio at playhead':'Añadir audio en el cabezal','Source preview':'Vista de origen','Timeline preview':'Vista de línea de tiempo','Timeline':'Línea de tiempo','Your preview appears here':'La vista previa aparece aquí','Play timeline':'Reproducir','Pause':'Pausa','Timeline playhead':'Cabezal','Clip details':'Detalles del clip','Select a timeline clip to edit its duration.':'Selecciona un clip para editar su duración.','Source in (frames)':'Entrada (fotogramas)','Duration (frames)':'Duración (fotogramas)','Apply trim':'Aplicar recorte','Mute':'Silenciar','Unmute':'Activar sonido','Split at playhead':'Dividir en el cabezal','Remove':'Eliminar','Use vertical stack':'Usar formato vertical','Use landscape':'Usar formato horizontal','Caption at playhead':'Subtítulo en el cabezal','Enter caption':'Escribe un subtítulo','Add caption':'Añadir subtítulo','Supporting footage':'Video de apoyo','Remove layer':'Eliminar capa','Drop a video here or use + on the media shelf':'Suelta un video aquí o usa +','Offline workspace':'Espacio sin conexión','Local command channel':'Comandos locales',
 'Local tools':'Herramientas locales','Leave blank to use executables from PATH.':'Deja vacío para usar PATH.','FFmpeg executable':'Ejecutable FFmpeg','FFprobe executable':'Ejecutable FFprobe','Cancel':'Cancelar','Save paths':'Guardar rutas',
 'Theme editor':'Editor de temas','Theme name':'Nombre del tema','Create theme':'Crear tema','Import theme':'Importar tema','Export theme':'Exportar tema','Apply':'Aplicar','Delete theme':'Eliminar tema','Built-in':'Integrado','Palette':'Paleta',
 'Local assistant':'Asistente local','Configure a local model in Tools for AI responses, or use /help.':'Configura un modelo local para respuestas de IA o usa /help.','Message':'Mensaje','Send':'Enviar','Apply proposal':'Aplicar propuesta','Working…':'Procesando…','Assistant ready.':'Asistente listo.',
 'Project saved.':'Proyecto guardado.','Trim applied.':'Recorte aplicado.','Tool paths saved.':'Rutas guardadas.','Discard unsaved changes?':'¿Descartar los cambios sin guardar?'
};
const tl:Record<string,string>={
 'Animation preset':'Preset ng animation','Rise (HyperFrames)':'Pag-angat (HyperFrames)','Entrance duration (frames)':'Tagal ng pagpasok (frames)','Rise distance (%)':'Layo ng pag-angat (%)','Caption background':'Background ng caption',
 'Control style':'Estilo ng mga control','Compact':'Compact','Material':'Material',
 'Export video':'I-export ang video','Resolution':'Resolusyon','Match sequence':'Gaya ng sequence','Frame rate':'Frame rate','Quality':'Kalidad','Smaller file':'Mas maliit na file','Balanced':'Balanse','High quality':'Mataas na kalidad','Export progress':'Progreso ng export','Choose output file':'Piliin ang output file','Exported':'Na-export',
 'Dev':'Dev','Development commands':'Mga command sa development','Reload app':'I-reload ang app','Open Developer Tools':'Buksan ang Developer Tools',
 'Ctrl or Alt + wheel':'Ctrl o Alt + scroll','Cmd or Option + wheel':'Cmd o Option + scroll',
 'Extract Audio':'Ihiwalay ang audio',
 'LOCAL STUDIO':'LOKAL NA STUDIO','New':'Bago','Open':'Buksan','Save':'I-save','Save as':'I-save bilang','Undo':'Ibalik','Redo':'Ulitin','Tools':'Mga tool','Export':'I-export','Theme':'Tema','Language':'Wika','Assistant':'Katulong','Close':'Isara','Minimize':'Liitan','Maximize':'Palakihin',
 'Media shelf':'Media library','Import':'I-import','Import videos from your computer to begin.':'Mag-import ng video mula sa iyong computer.','Add to timeline':'Idagdag sa timeline','Place as supporting footage at playhead':'Idagdag na supporting video','Add audio at playhead':'Idagdag ang audio sa playhead','Source preview':'Source preview','Timeline preview':'Timeline preview','Timeline':'Timeline','Your preview appears here':'Dito lalabas ang preview','Play timeline':'I-play','Pause':'I-pause','Timeline playhead':'Playhead','Clip details':'Detalye ng clip','Select a timeline clip to edit its duration.':'Pumili ng clip para baguhin ang haba.','Source in (frames)':'Simula (frames)','Duration (frames)':'Haba (frames)','Apply trim':'Ilapat ang trim','Mute':'I-mute','Unmute':'Ibalik ang tunog','Split at playhead':'Hatiin sa playhead','Remove':'Alisin','Use vertical stack':'Gamitin ang vertical','Use landscape':'Gamitin ang landscape','Caption at playhead':'Caption sa playhead','Enter caption':'Ilagay ang caption','Add caption':'Idagdag ang caption','Supporting footage':'Suportang video','Remove layer':'Alisin ang layer','Drop a video here or use + on the media shelf':'I-drop ang video dito o gamitin ang +','Offline workspace':'Offline workspace','Local command channel':'Lokal na command',
 'Local tools':'Lokal na mga tool','Leave blank to use executables from PATH.':'Iwanang blanko para gamitin ang PATH.','FFmpeg executable':'FFmpeg executable','FFprobe executable':'FFprobe executable','Cancel':'Kanselahin','Save paths':'I-save ang mga path',
 'Theme editor':'Theme editor','Theme name':'Pangalan ng tema','Create theme':'Gumawa ng tema','Import theme':'Mag-import ng tema','Export theme':'I-export ang tema','Apply':'Ilapat','Delete theme':'Burahin ang tema','Built-in':'Kasama','Palette':'Paleta',
 'Local assistant':'Lokal na katulong','Configure a local model in Tools for AI responses, or use /help.':'I-configure ang lokal na modelo sa Tools o gamitin ang /help.','Message':'Mensahe','Send':'Ipadala','Apply proposal':'Ilapat ang mungkahi','Working…':'Pinoproseso…','Assistant ready.':'Handa na ang katulong.',
 'Project saved.':'Na-save ang proyekto.','Trim applied.':'Nailapat ang trim.','Tool paths saved.':'Na-save ang mga path.','Discard unsaved changes?':'Itapon ang hindi na-save na pagbabago?'
};
Object.assign(es,{"Assets":"Recursos","Monitor":"Monitor","Settings":"Configuración","Sequence":"Secuencia","Command log":"Registro de comandos","Clear":"Limpiar","Audio layer":"Capa de audio","Add a video first.":"Añade un video primero.","Local LLM executable":"Ejecutable LLM local","Local LLM model":"Modelo LLM local","Whisper executable":"Ejecutable Whisper","Whisper model":"Modelo Whisper","Transcribe clip":"Transcribir clip","Transcribing…":"Transcribiendo…","Invalid theme file.":"Archivo de tema inválido.","Commands: /status, /split, /mute. Select a clip and position the playhead first.":"Comandos: /status, /split, /mute. Selecciona un clip y coloca el cabezal primero.","Unknown command or no clip selected.":"Comando desconocido o ningún clip seleccionado.","Clips":"Clips","Toggle clip audio":"Alternar audio del clip","Color bg":"Fondo","Color surface":"Superficie","Color panel":"Panel","Color raised":"Controles","Color line":"Bordes","Color text":"Texto","Color muted":"Texto secundario","Color accent":"Acento","Color accent-ink":"Texto de acento","Color focus":"Enfoque","Color hover":"Al pasar el cursor","Color clip":"Clip","Color screen":"Pantalla","Color shadow":"Sombra","Color caption-text":"Texto de subtítulos","Color caption-outline":"Contorno de subtítulos"});
Object.assign(tl,{"Assets":"Mga asset","Monitor":"Monitor","Settings":"Mga setting","Sequence":"Pagkakasunod","Command log":"Log ng command","Clear":"Linisin","Audio layer":"Audio layer","Add a video first.":"Magdagdag muna ng video.","Local LLM executable":"Lokal na LLM executable","Local LLM model":"Lokal na modelo ng LLM","Whisper executable":"Whisper executable","Whisper model":"Modelo ng Whisper","Transcribe clip":"I-transcribe ang clip","Transcribing…":"Tina-transcribe…","Invalid theme file.":"Hindi wastong file ng tema.","Commands: /status, /split, /mute. Select a clip and position the playhead first.":"Mga command: /status, /split, /mute. Pumili muna ng clip at ilagay ang playhead.","Unknown command or no clip selected.":"Hindi kilalang command o walang napiling clip.","Clips":"Mga clip","Toggle clip audio":"I-toggle ang audio ng clip","Color bg":"Background","Color surface":"Surface","Color panel":"Panel","Color raised":"Mga control","Color line":"Mga border","Color text":"Teksto","Color muted":"Pangalawang teksto","Color accent":"Accent","Color accent-ink":"Teksto ng accent","Color focus":"Focus","Color hover":"Hover","Color clip":"Clip","Color screen":"Screen","Color shadow":"Anino","Color caption-text":"Teksto ng caption","Color caption-outline":"Outline ng caption"});
Object.assign(es,{'Color danger':'Peligro','Color danger-ink':'Texto de peligro','Project changed during processing.':'El proyecto cambió durante el proceso.','Caption range already exists.':'Ya existe un subtítulo en ese intervalo.','Edit layer':'Editar capa','Start frame':'Fotograma inicial','Volume':'Volumen','Caption':'Subtítulo'});
Object.assign(tl,{'Color danger':'Panganib','Color danger-ink':'Teksto ng panganib','Project changed during processing.':'Nagbago ang proyekto habang pinoproseso.','Caption range already exists.':'May caption na sa saklaw na ito.','Edit layer':'I-edit ang layer','Start frame':'Simulang frame','Volume':'Lakas ng tunog','Caption':'Caption'});
Object.assign(es,{'Clip effects':'Efectos del clip','Start zoom':'Zoom inicial','End zoom':'Zoom final','Brightness':'Brillo','Contrast':'Contraste','Saturation':'Saturación','Fade in (frames)':'Entrada gradual (fotogramas)','Fade out (frames)':'Salida gradual (fotogramas)','Apply effects':'Aplicar efectos','Unable to play this media in the preview. Try an H.264 MP4.':'No se pudo reproducir. Prueba un MP4 H.264.'});
Object.assign(tl,{'Clip effects':'Mga epekto ng clip','Start zoom':'Panimulang zoom','End zoom':'Huling zoom','Brightness':'Liwanag','Contrast':'Contrast','Saturation':'Saturation','Fade in (frames)':'Fade in (frames)','Fade out (frames)':'Fade out (frames)','Apply effects':'Ilapat ang mga epekto','Unable to play this media in the preview. Try an H.264 MP4.':'Hindi ma-play ang media. Subukan ang H.264 MP4.'});
Object.assign(es,{'Export SRT':'Exportar SRT','Captions exported.':'Subtítulos exportados.'});
Object.assign(tl,{'Export SRT':'I-export ang SRT','Captions exported.':'Na-export ang mga caption.'});
Object.assign(es,{'Remove supporting footage before switching to landscape.':'Elimina el video de apoyo antes de cambiar al formato horizontal.'});
Object.assign(tl,{'Remove supporting footage before switching to landscape.':'Alisin muna ang supporting video bago lumipat sa landscape.'});
Object.assign(es,{'Media shelf width':'Ancho de biblioteca','Inspector width':'Ancho del inspector','Assistant width':'Ancho del asistente','Timeline zoom':'Zoom de línea de tiempo','Zoom out':'Alejar','Zoom in':'Acercar','Export WAV':'Exportar WAV'});
Object.assign(tl,{'Media shelf width':'Lapad ng media library','Inspector width':'Lapad ng inspector','Assistant width':'Lapad ng assistant','Timeline zoom':'Zoom ng timeline','Zoom out':'Lumayo','Zoom in':'Lumapit','Export WAV':'I-export ang WAV'});
Object.assign(es,{'Project settings':'Configuración del proyecto','Project name':'Nombre del proyecto','Resolution':'Resolución','Custom':'Personalizada','Width':'Ancho','Height':'Alto','Frame rate':'Fotogramas por segundo'});
Object.assign(tl,{'Project settings':'Mga setting ng proyekto','Project name':'Pangalan ng proyekto','Resolution':'Resolusyon','Custom':'Pasadya','Width':'Lapad','Height':'Taas','Frame rate':'Frame rate'});
export function useTranslation(locale:Locale) {
 return useCallback((key:string)=>locale==='es'?es[key]??key:locale==='tl'?tl[key]??key:key,[locale]);
}
export const locales:Record<Locale,string>={en:'English',es:'Español',tl:'Tagalog'};

Object.assign(es,{'Export history':'Historial de exportación','Refresh':'Actualizar','Loading exports…':'Cargando exportaciones…','No completed exports.':'No hay exportaciones completadas.','Open file':'Abrir archivo','Show in folder':'Mostrar en carpeta'});
Object.assign(tl,{'Export history':'Kasaysayan ng pag-export','Refresh':'I-refresh','Loading exports…':'Nilo-load ang mga export…','No completed exports.':'Walang natapos na export.','Open file':'Buksan ang file','Show in folder':'Ipakita sa folder'});
Object.assign(es,{'Start':'Inicio','Open editor':'Abrir editor','Workspace':'Espacio de trabajo','Plugins':'Complementos','Templates':'Plantillas','Recent projects':'Proyectos recientes','Landscape video':'Video horizontal','Vertical video':'Video vertical','Square video':'Video cuadrado','Portrait video':'Video de retrato','Stacked video':'Video apilado','4K video':'Video 4K'});
Object.assign(tl,{'Start':'Simula','Open editor':'Buksan ang editor','Workspace':'Workspace','Plugins':'Mga plugin','Templates':'Mga template','Recent projects':'Mga kamakailang proyekto','Landscape video':'Landscape na video','Vertical video':'Vertical na video','Square video':'Square na video','Portrait video':'Portrait na video','Stacked video':'Magkapatong na video','4K video':'4K na video'});
Object.assign(es,{'Back to start':'Volver al inicio','No installed presets.':'No hay ajustes preestablecidos instalados.'});
Object.assign(tl,{'Back to start':'Bumalik sa simula','No installed presets.':'Walang naka-install na preset.'});
Object.assign(es,{'Editor':'Editor'});
Object.assign(tl,{'Editor':'Editor'});
Object.assign(es,{'Projects':'Proyectos','Video Templates':'Plantillas de video','Animation Templates':'Plantillas de animación','Animation styles':'Estilos de animación','Start Animation':'Iniciar animación','Template info':'Información de plantilla','Pick a visual reference and start with an editable animated title.':'Elige una referencia visual y empieza con un título animado editable.','Edit this title in the inspector':'Edita este título en el inspector'});
Object.assign(tl,{'Projects':'Mga proyekto','Video Templates':'Mga template ng video','Animation Templates':'Mga template ng animation','Animation styles':'Mga istilo ng animation','Start Animation':'Simulan ang animation','Template info':'Impormasyon ng template','Pick a visual reference and start with an editable animated title.':'Pumili ng visual na sanggunian at magsimula sa nae-edit na animated na pamagat.','Edit this title in the inspector':'I-edit ang pamagat na ito sa inspector'});
Object.assign(es,{'Animated title intro':'Introducción con título animado','Vertical short starter':'Proyecto corto vertical','Interview lower third':'Rótulo para entrevista','Your title':'Tu título','Your subtitle':'Tu subtítulo','Your opening hook':'Tu frase inicial','Your call to action':'Tu llamada a la acción','Your caption':'Tu subtítulo','Guest name':'Nombre del invitado','Guest role':'Cargo del invitado'});
Object.assign(tl,{'Animated title intro':'Animated na pamagat','Vertical short starter':'Template para sa vertical short','Interview lower third':'Lower third para sa panayam','Your title':'Ang iyong pamagat','Your subtitle':'Ang iyong subtitle','Your opening hook':'Ang iyong pambungad','Your call to action':'Ang iyong panawagan','Your caption':'Ang iyong caption','Guest name':'Pangalan ng bisita','Guest role':'Tungkulin ng bisita'});
Object.assign(es,{'Go to beginning':'Ir al inicio','FCPXML':'FCPXML'});
Object.assign(tl,{'Go to beginning':'Pumunta sa simula','FCPXML':'FCPXML'});
Object.assign(es,{'Caption properties':'Propiedades del subtítulo','Content':'Contenido','Style':'Estilo','Position':'Posición'});
Object.assign(tl,{'Caption properties':'Mga katangian ng caption','Content':'Nilalaman','Style':'Estilo','Position':'Posisyon'});
Object.assign(es,{'Drop media to fill gap':'Suelta medios para rellenar el espacio'});
Object.assign(tl,{'Drop media to fill gap':'I-drop ang media para punan ang puwang'});

Object.assign(es,{'Filmstrip Sample 1':'Muestra de tira 1','Filmstrip Sample 2':'Muestra de tira 2','Filmstrip sample · 2 clips · 6 seconds':'Muestra de tira · 2 clips · 6 segundos','Open sample project':'Abrir proyecto de muestra'});
Object.assign(tl,{'Filmstrip Sample 1':'Halimbawa ng filmstrip 1','Filmstrip Sample 2':'Halimbawa ng filmstrip 2','Filmstrip sample · 2 clips · 6 seconds':'Halimbawa ng filmstrip · 2 clip · 6 segundo','Open sample project':'Buksan ang sample na proyekto'});
Object.assign(es,{'Rename project':'Renombrar proyecto','Export project':'Exportar proyecto','Delete project':'Eliminar proyecto'});
Object.assign(tl,{'Rename project':'Palitan ang pangalan ng proyekto','Export project':'I-export ang proyekto','Delete project':'Burahin ang proyekto'});
Object.assign(es,{'Saved projects will appear here.':'Los proyectos guardados aparecerán aquí.'});
Object.assign(tl,{'Saved projects will appear here.':'Dito lalabas ang mga naka-save na proyekto.'});
Object.assign(es,{'Delete project?':'¿Eliminar proyecto?','Delete this project file?':'¿Eliminar este archivo de proyecto?','Linked media files will stay on disk.':'Los archivos multimedia vinculados permanecerán en el disco.','Export project bundle':'Exportar paquete del proyecto'});
Object.assign(tl,{'Delete project?':'Burahin ang proyekto?','Delete this project file?':'Burahin ang file ng proyektong ito?','Linked media files will stay on disk.':'Mananatili sa disk ang mga naka-link na media file.','Export project bundle':'I-export ang bundle ng proyekto'});
Object.assign(es,{'Identify speakers automatically':'Identificar hablantes automáticamente','This uses the local diarization tool configured in Tools.':'Usa la herramienta local de diarización configurada en Herramientas.'});
Object.assign(tl,{'Identify speakers automatically':'Awtomatikong tukuyin ang mga nagsasalita','This uses the local diarization tool configured in Tools.':'Gagamitin nito ang lokal na diarization tool na naka-configure sa Tools.'});
Object.assign(es,{'Speaker diarization executable':'Ejecutable de diarización de hablantes','Speaker diarization model':'Modelo de diarización de hablantes'});
Object.assign(tl,{'Speaker diarization executable':'Speaker diarization executable','Speaker diarization model':'Modelo ng speaker diarization'});

Object.assign(es,{'Audio':'Audio'});
Object.assign(es,{'Project':'Proyecto','Insert':'Insertar','Text':'Texto','Caption':'Subtítulo','Sticker':'Pegatina','Emoji':'Emoji','Text properties':'Propiedades del texto','Add text':'Añadir texto','Drag the graphic in the preview to position it. Use its corner handles to resize.':'Arrastra el gráfico en la vista previa para cambiar su posición y usa las esquinas para cambiar su tamaño.','The graphic fades in and out over a quarter second.':'El gráfico aparece y desaparece durante un cuarto de segundo.','Check text and timing.':'Revisa el texto y la duración.'});
Object.assign(tl,{'Project':'Proyekto','Insert':'Ipasok','Text':'Teksto','Caption':'Caption','Sticker':'Sticker','Emoji':'Emoji','Text properties':'Mga katangian ng teksto','Add text':'Magdagdag ng teksto','Drag the graphic in the preview to position it. Use its corner handles to resize.':'I-drag ang graphic sa preview para ilipat at gamitin ang mga sulok para baguhin ang laki.','The graphic fades in and out over a quarter second.':'Nagfa-fade in at out ang graphic sa loob ng sangkapat na segundo.','Check text and timing.':'Suriin ang teksto at oras.'});
Object.assign(tl,{'Audio':'Audio'});
Object.assign(es,{
 'Add captions':'Añadir subtítulos','Add to project':'Añadir al proyecto','All media is linked.':'Todos los medios están vinculados.','All tags':'Todas las etiquetas','Edit tags':'Editar etiquetas',
 'End frame':'Fotograma final','Favorite':'Favorito','Favorites':'Favoritos','Gap':'Espacio','Import skill':'Importar habilidad','Local skills':'Habilidades locales','Maximum characters':'Caracteres máximos',
 'Media library':'Biblioteca multimedia','No library items found.':'No se encontraron medios.','Preview captions':'Previsualizar subtítulos','Relink media':'Vincular medios','Respect line breaks':'Respetar saltos de línea',
 'Save to library':'Guardar en biblioteca','Script':'Guion','Script to captions':'Subtítulos desde guion','Search library':'Buscar en biblioteca','Tags':'Etiquetas','Use with assistant':'Usar con el asistente',
 'Checking…':'Comprobando…','Locate file':'Localizar archivo',
 'Add speed segment':'Añadir segmento de velocidad','Check speed segments and source bounds.':'Revisa los segmentos y los límites del origen.',
 'Speed ramp':'Curva de velocidad','Preserve source span':'Conservar duración de origen','Reset speed':'Restablecer velocidad','Source duration':'Duración de origen','Timeline duration':'Duración de línea de tiempo',
 'Sequences':'Secuencias','Sequence 1':'Secuencia 1','New sequence':'Nueva secuencia','Duplicate sequence':'Duplicar secuencia','Rename':'Renombrar','Remove sequence':'Eliminar secuencia','Remove sequence?':'¿Eliminar la secuencia?','Sequence name':'Nombre de secuencia',
 'Editing presets':'Preajustes de edición','Install preset JSON':'Instalar preajuste JSON','Preset':'Preajuste','Select preset':'Seleccionar preajuste','Apply this preset to the current selection?':'¿Aplicar este preajuste a la selección?','Confirm apply':'Confirmar aplicación',
 'Clear reframe':'Quitar reencuadre','Auto reframe':'Reencuadre automático','Analyzing…':'Analizando…',
 'Drop audio to add a track':'Suelta audio para añadir una pista','Drop media for a new video track':'Suelta medios para crear una pista de video',
 'Select an audio source':'Selecciona una fuente de audio','Video asset required':'Se requiere un video',
 'Editing tools':'Herramientas de edición','Export formats':'Formatos de exportación','Snapping':'Ajuste magnético',
 'Transition':'Transición','Type':'Tipo','None':'Ninguno','Crossfade':'Fundido cruzado','Wipe left':'Barrido a la izquierda','Slide left':'Deslizar a la izquierda',
 'Transform keyframes':'Fotogramas clave de transformación','Select keyframe at playhead':'Seleccionar clave en el cabezal','Add keyframe at playhead':'Añadir clave en el cabezal',
 'Keyframe frame':'Fotograma clave','Easing':'Interpolación','Linear':'Lineal','Ease in':'Entrada suave','Ease out':'Salida suave','Ease in and out':'Entrada y salida suaves','Remove keyframe':'Eliminar clave',
 'Process audio':'Procesar audio','Processing mode':'Modo de procesamiento','Loudness normalization':'Normalización de sonoridad','Auto-duck music under voice':'Atenuar música con voz',
 'Stereo center extraction':'Extracción del centro estéreo','Music source':'Fuente de música','Audio source':'Fuente de audio','Voice source':'Fuente de voz','Target LUFS':'LUFS objetivo',
 'Center extraction uses the stereo sum and may retain other centered sounds.':'La suma estéreo puede conservar otros sonidos centrados.',
 'Built-in generation creates procedural art, tones and system speech. Configure another local generator in Tools for advanced models.':'La generación integrada crea arte procedural, tonos y voz del sistema. Configura otro generador local en Herramientas para modelos avanzados.'
});
Object.assign(tl,{
 'Add captions':'Magdagdag ng caption','Add to project':'Idagdag sa proyekto','All media is linked.':'Naka-link ang lahat ng media.','All tags':'Lahat ng tag','Edit tags':'I-edit ang mga tag',
 'End frame':'Huling frame','Favorite':'Paborito','Favorites':'Mga paborito','Gap':'Puwang','Import skill':'Mag-import ng skill','Local skills':'Mga lokal na skill','Maximum characters':'Pinakamaraming character',
 'Media library':'Media library','No library items found.':'Walang nahanap na media.','Preview captions':'I-preview ang mga caption','Relink media':'I-link muli ang media','Respect line breaks':'Sundin ang line breaks',
 'Save to library':'I-save sa library','Script':'Script','Script to captions':'Gawing caption ang script','Search library':'Maghanap sa library','Tags':'Mga tag','Use with assistant':'Gamitin sa assistant',
 'Checking…':'Sinusuri…','Locate file':'Hanapin ang file',
 'Add speed segment':'Magdagdag ng segment ng bilis','Check speed segments and source bounds.':'Suriin ang mga segment at hangganan ng source.',
 'Speed ramp':'Pagbabago ng bilis','Preserve source span':'Panatilihin ang haba ng source','Reset speed':'I-reset ang bilis','Source duration':'Haba ng source','Timeline duration':'Haba sa timeline',
 'Sequences':'Mga sequence','Sequence 1':'Sequence 1','New sequence':'Bagong sequence','Duplicate sequence':'Kopyahin ang sequence','Rename':'Palitan ang pangalan','Remove sequence':'Alisin ang sequence','Remove sequence?':'Alisin ang sequence?','Sequence name':'Pangalan ng sequence',
 'Editing presets':'Mga preset sa pag-edit','Install preset JSON':'I-install ang preset JSON','Preset':'Preset','Select preset':'Pumili ng preset','Apply this preset to the current selection?':'Ilapat ang preset sa napili?','Confirm apply':'Kumpirmahin',
 'Clear reframe':'Alisin ang reframe','Auto reframe':'Awtomatikong reframe','Analyzing…':'Sinusuri…',
 'Drop audio to add a track':'I-drop ang audio para magdagdag ng track','Drop media for a new video track':'I-drop ang media para sa bagong video track',
 'Select an audio source':'Pumili ng audio source','Video asset required':'Kailangan ng video',
 'Editing tools':'Mga tool sa pag-edit','Export formats':'Mga format ng export','Snapping':'Magdikit sa mga gilid',
 'Transition':'Transisyon','Type':'Uri','None':'Wala','Crossfade':'Crossfade','Wipe left':'Wipe pakaliwa','Slide left':'Slide pakaliwa',
 'Transform keyframes':'Mga keyframe ng transform','Select keyframe at playhead':'Piliin ang keyframe sa playhead','Add keyframe at playhead':'Magdagdag ng keyframe sa playhead',
 'Keyframe frame':'Frame ng keyframe','Easing':'Easing','Linear':'Linear','Ease in':'Banayad na simula','Ease out':'Banayad na pagtatapos','Ease in and out':'Banayad na simula at pagtatapos','Remove keyframe':'Alisin ang keyframe',
 'Process audio':'Iproseso ang audio','Processing mode':'Paraan ng pagproseso','Loudness normalization':'Ayusin ang lakas ng audio','Auto-duck music under voice':'Hinaan ang musika kapag may boses',
 'Stereo center extraction':'Kunin ang gitna ng stereo','Music source':'Pinagmulan ng musika','Audio source':'Pinagmulan ng audio','Voice source':'Pinagmulan ng boses','Target LUFS':'Target na LUFS',
 'Center extraction uses the stereo sum and may retain other centered sounds.':'Maaaring manatili ang ibang tunog sa gitna ng stereo.',
 'Built-in generation creates procedural art, tones and system speech. Configure another local generator in Tools for advanced models.':'Gumagawa ang built-in generator ng art, tono at system speech. Magtakda ng ibang lokal na generator sa Tools para sa advanced na modelo.'
});

Object.assign(es,{
 'Add marker':'Añadir marcador','Add synchronized video':'Añadir video sincronizado','Add video layer':'Añadir capa de video',
 'Alignment':'Alineación','Left':'Izquierda','Center':'Centro','Right':'Derecha','Horizontal position':'Posición horizontal','Vertical position':'Posición vertical',
 'Ambiguous match':'Coincidencia ambigua','Analyze loudness':'Analizar sonoridad','Apply gain':'Aplicar ganancia','Audio sync':'Sincronización de audio','Audio tools':'Herramientas de audio',
 'Before restore':'Antes de restaurar','Check text and fade durations.':'Revisa el texto y la duración de los fundidos.',
 'Clear range':'Borrar intervalo','Compare audio':'Comparar audio','Create snapshot':'Crear instantánea','Export bundle':'Exportar paquete',
 'Font size':'Tamaño de fuente','Marker':'Marcador','Marker name':'Nombre del marcador','Markers and range':'Marcadores e intervalo',
 'Media':'Contenido multimedia','Next marker':'Marcador siguiente','No reliable match':'Sin coincidencia fiable','No saved versions.':'No hay versiones guardadas.',
 'Open bundle':'Abrir paquete','Outline color':'Color del contorno','Previous marker':'Marcador anterior','Project history':'Historial del proyecto',
 'Project library':'Biblioteca de proyectos','Remove marker':'Eliminar marcador','Restore':'Restaurar','Ripple delete range':'Eliminar intervalo y cerrar el hueco',
 'Select audio layer':'Seleccionar capa de audio','Select source':'Seleccionar origen','Set in':'Marcar entrada','Set out':'Marcar salida',
 'Silent audio':'Audio silencioso','Snapshot':'Instantánea','Text':'Texto','Text color':'Color del texto','Timeline height':'Altura de la línea de tiempo',
 'Version label':'Nombre de la versión','Video layer':'Capa de video','Track':'Pista','Scale':'Escala','Opacity':'Opacidad','Animation':'Animación'
});
Object.assign(tl,{
 'Add marker':'Magdagdag ng marker','Add synchronized video':'Idagdag ang naka-sync na video','Add video layer':'Magdagdag ng video layer',
 'Alignment':'Pagkakahanay','Left':'Kaliwa','Center':'Gitna','Right':'Kanan','Horizontal position':'Pahalang na posisyon','Vertical position':'Patayong posisyon',
 'Ambiguous match':'Hindi tiyak na tugma','Analyze loudness':'Suriin ang lakas ng audio','Apply gain':'Ilapat ang gain','Audio sync':'Pag-sync ng audio','Audio tools':'Mga tool sa audio',
 'Before restore':'Bago ibalik','Check text and fade durations.':'Suriin ang teksto at tagal ng fade.',
 'Clear range':'Burahin ang saklaw','Compare audio':'Ihambing ang audio','Create snapshot':'Gumawa ng snapshot','Export bundle':'I-export ang bundle',
 'Font size':'Laki ng font','Marker':'Marker','Marker name':'Pangalan ng marker','Markers and range':'Mga marker at saklaw',
 'Media':'Media','Next marker':'Susunod na marker','No reliable match':'Walang tiyak na tugma','No saved versions.':'Walang naka-save na bersyon.',
 'Open bundle':'Buksan ang bundle','Outline color':'Kulay ng outline','Previous marker':'Nakaraang marker','Project history':'Kasaysayan ng proyekto',
 'Project library':'Library ng proyekto','Remove marker':'Alisin ang marker','Restore':'Ibalik','Ripple delete range':'Tanggalin ang saklaw at isara ang puwang',
 'Select audio layer':'Pumili ng audio layer','Select source':'Pumili ng source','Set in':'Itakda ang simula','Set out':'Itakda ang dulo',
 'Silent audio':'Walang tunog','Snapshot':'Snapshot','Text':'Teksto','Text color':'Kulay ng teksto','Timeline height':'Taas ng timeline',
 'Version label':'Pangalan ng bersyon','Video layer':'Video layer','Track':'Track','Scale':'Sukat','Opacity':'Opacity','Animation':'Animasyon'
});

Object.assign(es,{
 'Click a word to seek. Shift-click to select a range.':'Haz clic en una palabra para ir a ella. Usa Mayús y clic para seleccionar un intervalo.',
 'Confirm delete':'Confirmar eliminación','Delete selected range':'Eliminar intervalo seleccionado',
 'Delete this range and shift later clips?':'¿Eliminar este intervalo y desplazar los clips posteriores?',
 'Matches':'Coincidencias','Search transcript':'Buscar en la transcripción','Suggested pauses':'Pausas sugeridas','Transcript editor':'Editor de transcripción'
});
Object.assign(tl,{
 'Click a word to seek. Shift-click to select a range.':'I-click ang salita para puntahan ito. Gamitin ang Shift-click para pumili ng saklaw.',
 'Confirm delete':'Kumpirmahin ang pagtanggal','Delete selected range':'Tanggalin ang napiling saklaw',
 'Delete this range and shift later clips?':'Tanggalin ang saklaw at ilipat ang mga susunod na clip?',
 'Matches':'Mga tugma','Search transcript':'Hanapin sa transcript','Suggested pauses':'Mga mungkahing pause','Transcript editor':'Editor ng transcript'
});

Object.assign(es,{
 '3D LUT':'LUT 3D','Accent color':'Color de acento','Background color':'Color de fondo','Check graphic timing and text.':'Revisa el tiempo y el texto del gráfico.',
 'Choose LUT':'Elegir LUT','Chroma key':'Clave cromática','Clear LUT':'Quitar LUT','Key color':'Color clave','Similarity':'Similitud','Blend':'Mezcla',
 'Generate media':'Generar contenido multimedia','Generation prompt':'Instrucción de generación',
 'Generation runs using your configured local tool. Configure its path in Tools.':'La generación usa la herramienta local configurada. Configura su ruta en Herramientas.',
 'Local generator executable':'Ejecutable del generador local','Media type':'Tipo de contenido','Generate':'Generar','Generating…':'Generando…',
 'Image':'Imagen','Video':'Video','Speech':'Voz','Music':'Música','Sound effect':'Efecto de sonido',
 'Import SRT':'Importar SRT','Import captions':'Importar subtítulos','Captions':'Subtítulos','Subtitle file':'Archivo de subtítulos',
 'Microphone permission denied.':'Se denegó el permiso del micrófono.','Recording failed.':'Falló la grabación.','Recording…':'Grabando…',
 'Save recording':'Guardar grabación','Stop recording':'Detener grabación','Record':'Grabar','Voice-over recorder':'Grabador de voz en off',
 'No LUT selected':'Ningún LUT seleccionado','Motion graphics':'Gráficos animados','Lower third':'Rótulo inferior','Progress':'Progreso',
 'Template':'Plantilla','Title':'Título','Visual effects':'Efectos visuales','Mute selected':'Silenciar selección',
 'Ripple delete selected':'Eliminar selección y cerrar el hueco','Speed':'Velocidad','Select multiple clips':'Seleccionar varios clips'
});
Object.assign(tl,{
 '3D LUT':'3D LUT','Accent color':'Kulay ng accent','Background color':'Kulay ng background','Check graphic timing and text.':'Suriin ang oras at teksto ng graphic.',
 'Choose LUT':'Pumili ng LUT','Chroma key':'Chroma key','Clear LUT':'Alisin ang LUT','Key color':'Kulay ng key','Similarity':'Pagkakatulad','Blend':'Paghahalo',
 'Generate media':'Bumuo ng media','Generation prompt':'Panuto sa pagbuo',
 'Generation runs using your configured local tool. Configure its path in Tools.':'Gagamitin ang lokal na tool na naka-configure. Itakda ang path nito sa Tools.',
 'Local generator executable':'Lokal na generator executable','Media type':'Uri ng media','Generate':'Bumuo','Generating…':'Binubuo…',
 'Image':'Larawan','Video':'Video','Speech':'Boses','Music':'Musika','Sound effect':'Sound effect',
 'Import SRT':'Mag-import ng SRT','Import captions':'Mag-import ng caption','Captions':'Mga caption','Subtitle file':'Subtitle file',
 'Microphone permission denied.':'Tinanggihan ang pahintulot sa mikropono.','Recording failed.':'Nabigo ang pagre-record.','Recording…':'Nagre-record…',
 'Save recording':'I-save ang recording','Stop recording':'Itigil ang recording','Record':'Mag-record','Voice-over recorder':'Voice-over recorder',
 'No LUT selected':'Walang napiling LUT','Motion graphics':'Mga animated graphic','Lower third':'Rótulo sa ibaba','Progress':'Progreso',
 'Template':'Template','Title':'Pamagat','Visual effects':'Mga visual effect','Mute selected':'I-mute ang napili',
 'Ripple delete selected':'Tanggalin ang napili at isara ang puwang','Speed':'Bilis','Select multiple clips':'Pumili ng maraming clip'
});
Object.assign(es,{
 'Add look':'Añadir efecto','Amount':'Intensidad','Browse projects':'Explorar proyectos','Configure Pexels':'Configurar Pexels',
 'Confirm remove':'Confirmar eliminación','Download':'Descargar','Duplicate':'Duplicar','File missing':'Archivo perdido',
 'Look':'Efecto','Move down':'Mover abajo','Move up':'Mover arriba','New project':'Nuevo proyecto','Next page':'Página siguiente',
 'No recent projects':'No hay proyectos recientes','No stock results.':'No hay resultados de stock.','Pexels API key':'Clave API de Pexels',
 'Previous page':'Página anterior','Project dashboard':'Panel de proyectos','Remove from list':'Quitar de la lista',
 'Search':'Buscar','Search recent projects':'Buscar proyectos recientes','Search stock media':'Buscar contenido de stock',
 'Stock media':'Contenido de stock','View attribution':'Ver atribución','Visit Pexels':'Visitar Pexels','Visual looks':'Efectos visuales',
 'Grayscale':'Escala de grises','Sepia':'Sepia','Invert':'Invertir','Warm':'Cálido','Cool':'Frío',
 'Vignette':'Viñeta','Pixelate':'Pixelar','Blur':'Desenfoque','Posterize':'Posterizar'
});
Object.assign(tl,{
 'Add look':'Magdagdag ng effect','Amount':'Tindi','Browse projects':'Mag-browse ng mga proyekto','Configure Pexels':'I-configure ang Pexels',
 'Confirm remove':'Kumpirmahin ang pagtanggal','Download':'I-download','Duplicate':'Kopyahin','File missing':'Nawawala ang file',
 'Look':'Effect','Move down':'Ilipat pababa','Move up':'Ilipat pataas','New project':'Bagong proyekto','Next page':'Susunod na pahina',
 'No recent projects':'Walang kamakailang proyekto','No stock results.':'Walang nahanap na stock.','Pexels API key':'Pexels API key',
 'Previous page':'Nakaraang pahina','Project dashboard':'Dashboard ng proyekto','Remove from list':'Alisin sa listahan',
 'Search':'Maghanap','Search recent projects':'Hanapin ang mga kamakailang proyekto','Search stock media':'Maghanap ng stock media',
 'Stock media':'Stock media','View attribution':'Tingnan ang attribution','Visit Pexels':'Bisitahin ang Pexels','Visual looks':'Mga visual effect',
 'Grayscale':'Grayscale','Sepia':'Sepia','Invert':'Baligtarin','Warm':'Mainit','Cool':'Malamig',
 'Vignette':'Vignette','Pixelate':'I-pixelate','Blur':'Palabuin','Posterize':'Posterize'
});
Object.assign(es,{'Add gain key at playhead':'Añadir clave de ganancia en el cabezal','Both fades':'Ambos fundidos','Clear gain keys':'Borrar claves de ganancia','Fade in':'Entrada gradual','Fade out':'Salida gradual','Gain automation':'Automatización de ganancia','Gain multiplier':'Multiplicador de ganancia'});
Object.assign(tl,{'Add gain key at playhead':'Magdagdag ng gain key sa playhead','Both fades':'Parehong fade','Clear gain keys':'Burahin ang gain keys','Fade in':'Fade in','Fade out':'Fade out','Gain automation':'Awtomasyon ng gain','Gain multiplier':'Multiplier ng gain'});
Object.assign(es,{'Duotone':'Dos tonos','Film grain':'Grano de película','Mirror':'Espejo','Shadow color':'Color de sombras','Highlight color':'Color de luces'});
Object.assign(tl,{'Duotone':'Dalawang tono','Film grain':'Film grain','Mirror':'Salamin','Shadow color':'Kulay ng anino','Highlight color':'Kulay ng maliwanag na bahagi'});
Object.assign(es,{
 'Add rectangle':'Añadir rectángulo','Add text element':'Añadir texto','Assign speaker':'Asignar hablante','Caption speakers':'Hablantes de subtítulos',
 'Clear selection':'Borrar selección','Color':'Color','Custom color':'Color personalizado','Custom design':'Diseño personalizado',
 'Export design':'Exportar diseño','Graphic design':'Diseño gráfico','Import design':'Importar diseño','Rectangle':'Rectángulo',
 'Select all':'Seleccionar todo','Speaker':'Hablante','Target language':'Idioma de destino','Translate':'Traducir','Translate captions':'Traducir subtítulos',
 'Translation uses the configured local model. Review changes before applying.':'La traducción usa el modelo local configurado. Revisa los cambios antes de aplicarlos.',
 'Use {text} to insert the graphic text.':'Usa {text} para insertar el texto del gráfico.','Width':'Ancho','Height':'Alto'
});
Object.assign(tl,{
 'Add rectangle':'Magdagdag ng parihaba','Add text element':'Magdagdag ng teksto','Assign speaker':'Itakda ang speaker','Caption speakers':'Mga speaker ng caption',
 'Clear selection':'Burahin ang pinili','Color':'Kulay','Custom color':'Pasadyang kulay','Custom design':'Pasadyang disenyo',
 'Export design':'I-export ang disenyo','Graphic design':'Graphic design','Import design':'I-import ang disenyo','Rectangle':'Parihaba',
 'Select all':'Piliin lahat','Speaker':'Speaker','Target language':'Target na wika','Translate':'Isalin','Translate captions':'Isalin ang mga caption',
 'Translation uses the configured local model. Review changes before applying.':'Lokal na modelo ang ginagamit sa pagsasalin. Suriin ang mga pagbabago bago ilapat.',
 'Use {text} to insert the graphic text.':'Gamitin ang {text} para ilagay ang teksto ng graphic.','Width':'Lapad','Height':'Taas'
});
Object.assign(es,{'Add media folder':'Añadir carpeta multimedia','Cancel folder scan':'Cancelar análisis de carpeta'});
Object.assign(tl,{'Add media folder':'Magdagdag ng media folder','Cancel folder scan':'Kanselahin ang folder scan'});
Object.assign(es,{'Fisheye':'Ojo de pez','Kaleidoscope':'Caleidoscopio','RGB split':'Separación RGB'});
Object.assign(tl,{'Fisheye':'Fisheye','Kaleidoscope':'Kaleidoscope','RGB split':'RGB split'});
Object.assign(es,{'Fade':'Fundido','Wipe right':'Barrido a la derecha','Wipe up':'Barrido hacia arriba','Wipe down':'Barrido hacia abajo','Slide right':'Deslizar a la derecha','Slide up':'Deslizar hacia arriba','Slide down':'Deslizar hacia abajo','Dip to black':'Fundido a negro','Dip to white':'Fundido a blanco','Circle open':'Apertura circular'});
Object.assign(tl,{'Fade':'Fade','Wipe right':'Wipe pakanan','Wipe up':'Wipe pataas','Wipe down':'Wipe pababa','Slide right':'Slide pakanan','Slide up':'Slide pataas','Slide down':'Slide pababa','Dip to black':'Fade sa itim','Dip to white':'Fade sa puti','Circle open':'Bukas na bilog'});
Object.assign(es,{'Custom pixel effect':'Efecto de píxeles personalizado','Red expression':'Expresión roja','Green expression':'Expresión verde','Blue expression':'Expresión azul','Pixel expression help':'Variables y funciones','Channel rotation':'Rotar canales'});
Object.assign(tl,{'Custom pixel effect':'Pasadyang pixel effect','Red expression':'Expression ng pula','Green expression':'Expression ng berde','Blue expression':'Expression ng asul','Pixel expression help':'Mga variable at function','Channel rotation':'Ikutin ang mga channel'});
Object.assign(es,{'Sound library':'Biblioteca de sonidos','Freesound API key':'Clave API de Freesound','Configure Freesound':'Configurar Freesound','Search sounds':'Buscar sonidos','License':'Licencia','Downloads use the licensed MP3 preview. Check the license before use.':'Las descargas usan la vista previa MP3 con licencia. Revisa la licencia antes de usarla.'});
Object.assign(tl,{'Sound library':'Library ng tunog','Freesound API key':'Freesound API key','Configure Freesound':'I-configure ang Freesound','Search sounds':'Maghanap ng tunog','License':'Lisensya','Downloads use the licensed MP3 preview. Check the license before use.':'Gamit ang lisensyadong MP3 preview sa download. Suriin ang lisensya bago gamitin.'});
Object.assign(es,{'Caption styles':'Estilos de subtítulos','Style':'Estilo','Standard':'Estándar','Subtitles':'Subtítulos','Highlight':'Resaltado','Minimal':'Minimalista','Soft fade':'Fundido suave'});
Object.assign(tl,{'Caption styles':'Mga estilo ng caption','Style':'Estilo','Standard':'Karaniwan','Subtitles':'Mga subtitle','Highlight':'Itampok','Minimal':'Minimal','Soft fade':'Banayad na fade'});
Object.assign(es,{'Timeline display':'Vista de línea de tiempo','Clip labels':'Etiquetas de clips','Track labels':'Etiquetas de pistas','Filmstrip thumbnails':'Miniaturas','Audio waveforms':'Formas de onda','Main video':'Video principal','Select clip':'Seleccionar clip','Copy frame details':'Copiar detalles del fotograma','Frame details copied.':'Detalles copiados.','Duplicate clip':'Duplicar clip','Split at clicked frame':'Dividir en el fotograma pulsado','Copy effects':'Copiar efectos','Paste effects':'Pegar efectos','Edit clip settings':'Editar clip','Delete clip':'Eliminar clip','Ripple delete clip':'Eliminar y cerrar espacio','Move playhead here':'Mover cabezal aquí','Timeline playhead':'Cabezal de reproducción'});
Object.assign(tl,{'Timeline display':'Display ng timeline','Clip labels':'Mga label ng clip','Track labels':'Mga label ng track','Filmstrip thumbnails':'Mga thumbnail','Audio waveforms':'Mga waveform ng audio','Main video':'Pangunahing video','Select clip':'Piliin ang clip','Copy frame details':'Kopyahin ang detalye ng frame','Frame details copied.':'Nakopya ang detalye.','Duplicate clip':'Doblehin ang clip','Split at clicked frame':'Hatiin sa napiling frame','Copy effects':'Kopyahin ang effects','Paste effects':'I-paste ang effects','Edit clip settings':'I-edit ang clip','Delete clip':'Tanggalin ang clip','Ripple delete clip':'Tanggalin at isara ang puwang','Move playhead here':'Ilipat ang playhead dito'});
Object.assign(es,{'Search media':'Buscar medios','Media type':'Tipo de medio','All media':'Todos los medios','Videos':'Videos','Images':'Imágenes','Audio':'Audio'});
Object.assign(tl,{'Search media':'Maghanap ng media','Media type':'Uri ng media','All media':'Lahat ng media','Videos':'Mga video','Images':'Mga larawan','Audio':'Audio'});
Object.assign(es,{'Unable to play this audio.':'No se pudo reproducir este audio.'});
Object.assign(tl,{'Unable to play this audio.':'Hindi ma-play ang audio na ito.'});
Object.assign(es,{'Hide track':'Ocultar pista','Show track':'Mostrar pista','Mute track':'Silenciar pista','Unmute track':'Activar sonido de pista'});
Object.assign(tl,{'Hide track':'Itago ang track','Show track':'Ipakita ang track','Mute track':'I-mute ang track','Unmute track':'I-unmute ang track'});
Object.assign(es,{'Lock track':'Bloquear pista','Unlock track':'Desbloquear pista'});
Object.assign(tl,{'Lock track':'I-lock ang track','Unlock track':'I-unlock ang track'});
Object.assign(es,{'Duration':'Duración','Open project':'Abrir proyecto'});
Object.assign(tl,{'Duration':'Tagal','Open project':'Buksan ang proyekto'});
Object.assign(es,{'Some files could not be imported.':'No se pudieron importar algunos archivos.'});
Object.assign(tl,{'Some files could not be imported.':'Hindi na-import ang ilang file.'});
Object.assign(es,{'Media actions':'Acciones de medios','Preview media':'Previsualizar medio','Copy file path':'Copiar ruta del archivo','Remove from project':'Quitar del proyecto','Remove from project shelf':'Quitar de la biblioteca del proyecto','Remove unused media':'Quitar medios sin usar','Media is used in a project sequence.':'El medio se utiliza en una secuencia del proyecto.','Media item not found.':'No se encontró el medio.','Media removed from project.':'Medio quitado del proyecto.','File path copied.':'Ruta del archivo copiada.'});
Object.assign(tl,{'Media actions':'Mga aksyon sa media','Preview media':'I-preview ang media','Copy file path':'Kopyahin ang path ng file','Remove from project':'Alisin sa proyekto','Remove from project shelf':'Alisin sa media shelf ng proyekto','Remove unused media':'Alisin ang hindi ginagamit na media','Media is used in a project sequence.':'Ginagamit ang media sa sequence ng proyekto.','Media item not found.':'Hindi nakita ang media.','Media removed from project.':'Inalis ang media sa proyekto.','File path copied.':'Nakopya ang path ng file.'});
Object.assign(es,{'Workspace folders':'Carpetas del espacio de trabajo','Projects folder':'Carpeta de proyectos','Assets folder':'Carpeta de recursos','Exports folder':'Carpeta de exportaciones','Project files saved by the editor.':'Archivos de proyecto guardados por el editor.','Reusable media, downloads and generated assets.':'Medios reutilizables, descargas y recursos generados.','Rendered videos, audio and other exports.':'Videos renderizados, audio y otras exportaciones.','Loading folders…':'Cargando carpetas…','Change folder':'Cambiar carpeta','Open folder':'Abrir carpeta'});
Object.assign(tl,{'Workspace folders':'Mga folder ng workspace','Projects folder':'Folder ng mga proyekto','Assets folder':'Folder ng mga asset','Exports folder':'Folder ng mga export','Project files saved by the editor.':'Mga project file na na-save ng editor.','Reusable media, downloads and generated assets.':'Magagamit muling media, download at ginawang mga asset.','Rendered videos, audio and other exports.':'Mga ni-render na video, audio at iba pang export.','Loading folders…':'Nilo-load ang mga folder…','Change folder':'Palitan ang folder','Open folder':'Buksan ang folder'});
Object.assign(es,{'Agent':'Agente','Local model':'Modelo local','Edit mode':'Modo de edición','Review edits':'Revisar cambios','Live edit':'Edición en vivo','Ask only':'Solo preguntas','No edits':'Sin cambios','Applied':'Aplicado','Frame':'Fotograma','Cancelled':'Cancelado','Select a clip and place the playhead where you want to edit.':'Selecciona un clip y coloca el cabezal donde quieras editar.','Slow zoom on the selected clip':'Zoom lento en el clip seleccionado','Add a title here':'Añade un título aquí','Sends chat and timeline data to the selected CLI.':'Envía el chat y los datos de la línea de tiempo a la CLI seleccionada.','Timeline changed. Request a fresh edit.':'La línea de tiempo cambió. Solicita otra edición.'});
Object.assign(tl,{'Agent':'Ahente','Local model':'Lokal na modelo','Edit mode':'Paraan ng pag-edit','Review edits':'Suriin ang mga edit','Live edit':'Live na edit','Ask only':'Tanong lang','No edits':'Walang pagbabago','Applied':'Inilapat','Frame':'Frame','Cancelled':'Kinansela','Select a clip and place the playhead where you want to edit.':'Pumili ng clip at ilagay ang playhead kung saan mo gustong mag-edit.','Slow zoom on the selected clip':'Dahan-dahang mag-zoom sa napiling clip','Add a title here':'Maglagay ng pamagat dito','Sends chat and timeline data to the selected CLI.':'Ipinapadala ang chat at datos ng timeline sa napiling CLI.','Timeline changed. Request a fresh edit.':'Nagbago ang timeline. Humiling ng bagong edit.'});
