/** Two cut edges form an A around a playhead. Colors follow the active theme. */
export function StudioBrand() {
  return (
    <>
      <svg className="studio-monogram" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path fill="currentColor" d="M1 21 10 3h4l9 18h-5L12 8.5 6 21Z" />
        <path className="studio-playhead" fill="currentColor" d="M10 14.5 15.5 18 10 21.5Z" />
      </svg>
      <b>Agentic Editor <span>Pro</span></b>
    </>
  );
}
