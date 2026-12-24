import './AiLoadingRobot.css';
/** CSS-only gaze animation: no timer or React render on each frame. */
export function AiLoadingRobot() {
  return <span className="ai-loading-robot" aria-hidden="true"><span className="ai-loading-robot-face"><span className="ai-loading-robot-eyes" /></span></span>;
}
