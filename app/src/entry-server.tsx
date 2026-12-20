import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import { Shell } from './App';
import About from './pages/About';
import Lab from './pages/Lab';
import NotFound from './pages/NotFound';
import { CholeskyTopic, LuTopic, Overview, QrTopic, StabilityTopic } from './pages/learn/topics';

export function render(path: string): string {
  return renderToString(
    <StaticRouter location={path}>
      <Shell pages={{ Lab, Overview, LuTopic, CholeskyTopic, QrTopic, StabilityTopic, About, NotFound }} />
    </StaticRouter>,
  );
}
