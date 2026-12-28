import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import nova from 'starlight-theme-nova';
import react from '@astrojs/react';
import { readFileSync } from 'node:fs';
import { normalizeBase } from '../../scripts/p07_catalog.mjs';
const base=normalizeBase(process.env.LANDAU_BASE||'/');
const sidebar=JSON.parse(readFileSync(new URL('./src/generated/sidebar.json',import.meta.url),'utf8'));
export default defineConfig({output:'static',base,trailingSlash:'always',server:{host:'127.0.0.1',port:4321},integrations:[react(),starlight({title:'Landau Math Lab',defaultLocale:'root',locales:{root:{label:'Русский',lang:'ru'}},sidebar,components:{ThemeProvider:'./src/components/LandauThemeProvider.astro',ThemeSelect:'./src/components/LandauThemeSelect.astro'},customCss:['./src/styles/landau.css'],plugins:[nova({stylingSystem:'css',nav:[{label:'Учебник',href:base+'math/'},{label:'Маршруты',href:base+'routes/'},{label:'Состояние',href:base+'status/'}]})]})]});
