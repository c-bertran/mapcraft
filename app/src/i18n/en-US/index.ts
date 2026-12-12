import components from './components';
import layouts from './layouts';
import pages from './pages';

export default {
	app: {
		undo: 'Undo',
		redo: 'Redo',
		title: 'Mapcraft',
		fullscreen: 'Fullscreen',
		minimize: 'Minimize',
		maximize: 'Maximize',
		close: 'Close',
		logError: 'Waiting for the game log file',
		search: 'Search or act'
	},
	builtin: {} as Record<string, unknown>,
	plugin: {} as Record<string, unknown>,
	components,
	layouts,
	pages
};
