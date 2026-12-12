import components from './components';
import layouts from './layouts';
import pages from './pages';

export default {
	app: {
		undo: 'Annuler',
		redo: 'Rétablir',
		title: 'Mapcraft',
		fullscreen: 'Plein écran',
		minimize: 'Réduire',
		maximize: 'Maximiser',
		close: 'Fermer',
		logError: 'En attente du fichier log du jeu',
		search: 'Rechercher ou agir'
	},
	builtin: {} as Record<string, unknown>,
	plugin: {} as Record<string, unknown>,
	components,
	layouts,
	pages
};
