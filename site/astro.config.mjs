import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import vue from '@astrojs/vue';
import { readFileSync } from 'node:fs';

// No mcfunction grammar exists on npm: small hand-made one, committed next to this file.
const mcfunction = JSON.parse(readFileSync(new URL('./mcfunction.tmLanguage.json', import.meta.url), 'utf8'));

const t = (en, fr) => ({ label: en, translations: { fr } });

export default defineConfig({
  site: 'https://mapcraft.app',
  integrations: [
    vue(),
    starlight({
      title: 'Mapcraft',
      logo: { src: './src/mapcraft.png', alt: '' },
      customCss: ['./src/styles/base.css'],
      components: {
        Hero: './src/components/Hero.astro',
        Footer: './src/components/Footer.astro',
      },
      favicon: '/favicon.ico',
      social: [
        { icon: 'github', label: 'GitHub', href: 'https://github.com/c-bertran/mapcraft' },
        { icon: 'discord', label: 'Discord', href: 'https://discord.gg/PMEFsW3ac9' },
      ],
      defaultLocale: 'root',
      locales: {
        root: { label: 'English', lang: 'en' },
        fr: { label: 'Français', lang: 'fr' },
      },
      expressiveCode: { defaultProps: { wrap: true }, shiki: { langs: [mcfunction] } },
      sidebar: [
        { ...t('Download', 'Télécharger'), slug: 'download' },
        { ...t('Welcome', 'Bienvenue'), slug: 'about' },
        { ...t('Getting started', 'Démarrage'), slug: 'startup' },
        { ...t('Build', 'Construction'), slug: 'build' },
        {
          ...t('Editors', 'Outils'),
          items: ['zones', 'flows', 'cutscene', 'sound', 'advancement', 'recipe', 'utility'].map((s) => ({ slug: `editors/${s}` })),
        },
        {
          ...t('Datapack commands', 'Commandes du pack de données'),
          items: [
            { ...t('Overview', 'Présentation'), slug: 'datapack' },
            ...['instant-teleportation', 'mathematics', 'player', 'target-block'].map((s) => ({ slug: `datapack/${s}` })),
          ],
        },
      ],
    }),
  ],
});
