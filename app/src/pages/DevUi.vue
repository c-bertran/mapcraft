<script setup lang="ts">
// Dev-only gallery of the Mapcraft kit (route /dev/ui, registered only when import.meta.env.DEV).
import { reactive, ref } from 'vue';
import {
  McButton, McCallout, McCheckbox, McCoords, McDialog, McEmpty, McField, McInput, McItemPicker, McList, McMenu, McRow, McSection,
  McSegmented, McSelect, McSlider, McSplitter, McSplitterHandle, McSplitterPanel, McSwitch, McTable, McTabs, McToastHost, McTooltip, McTree, useToast
} from '@/app/ui';
import type { TreeNode } from '@/app/ui/McTree.vue';

const toast = useToast();
const themes = [{ cls: 't-light', tag: 'CLAIR' }, { cls: 't-dark', tag: 'SOMBRE' }];

// One state shared by both themes: editing one side shows on the other.
const s = reactive({
  text: 'epee_de_braise', num: 3, area: 'Une ligne\nDeux lignes', coords: { x: -142, y: 62, z: 318 }, sel: 'once', item: 'minecraft:iron_ingot' as string,
  sw: true, chk: true as boolean | 'indeterminate', seg: 'a', slider: 40,
  tab: 'recipe', open: false, tree: undefined as TreeNode | undefined, expanded: ['temple'], row: 'trouver', zone: 'entree_temple', dialog: false
});
const tabs = [
  { value: 'recipe', label: 'epee_de_braise', icon: 'grid_on', kind: 'k-rec', dirty: true },
  { value: 'adv', label: 'trouver_le_tresor', icon: 'dataset', kind: 'k-adv', closable: true },
  { value: 'cut', label: 'intro_temple', icon: 'videocam', kind: 'k-cut', closable: true }
];
const tree: TreeNode[] = [{
  id: 'temple', label: 'Le Temple Oublié',
  children: [
    { id: 'entrer', label: 'Entrer dans le temple', icon: 'dataset', kind: 'k-adv' },
    { id: 'trouver', label: 'Trouver le trésor', icon: 'dataset', kind: 'k-adv', dirty: true },
    { id: 'survivre', label: 'Survivre au piège', icon: 'dataset', kind: 'k-adv', meta: 3 }
  ]
}];
const columns = [{ key: 'name', label: 'Nom' }, { key: 'origin', label: 'Origine', num: true }, { key: 'size', label: 'Taille', num: true }, { key: 'mode', label: 'Mode' }];
const rows = [
  { name: 'entree_temple', origin: '-142 62 318', size: '14×9×10', mode: 'une seule fois' },
  { name: 'salle_du_tresor', origin: '-98 41 355', size: '8×5×8', mode: 'répétable' },
  { name: 'porte_nord', origin: '-150 64 290', size: '5×6×2', mode: 'répétable' }
];
const menu = [
  { id: 'open', label: 'Ouvrir', icon: 'open_in_new', shortcut: '↵' },
  { id: 'rename', label: 'Renommer', icon: 'edit', shortcut: 'R' },
  { id: 'dup', label: 'Dupliquer', icon: 'content_copy', shortcut: 'D' },
  { separator: true },
  { id: 'del', label: 'Supprimer', icon: 'delete', shortcut: 'Suppr', danger: true }
];
const last = ref('');
const undo = { label: 'Annuler', run: () => { last.value = 'undo'; } };
</script>

<template>
  <main class="dev">
    <h1>Mapcraft UI kit</h1>
    <McToastHost />
    <div class="duo">
      <div v-for="th in themes" :key="th.cls" class="pane" :class="th.cls">
        <span class="tag">{{ th.tag }}</span>

        <h3>McButton</h3>
        <div class="row gap-2">
          <McButton variant="primary" label="Primaire" />
          <McButton label="Secondaire" />
          <McButton variant="ghost" label="Ghost" />
          <McButton variant="danger" icon="delete" label="Supprimer" />
          <McButton variant="generate" icon="deployed_code" label="Générer" />
          <McButton icon="add" label="Petit" :size="24" />
          <McButton icon="settings" aria-label="Réglages" />
          <McButton loading label="Charge" />
          <McButton disabled label="Désactivé" />
        </div>

        <h3>McField, McInput, McCoords</h3>
        <McInput v-model="s.text" label="Nom" mono help="Identifiant en minuscules" />
        <McInput v-model="s.num" type="number" label="Nombre" suffix="blocs" />
        <McInput v-model="s.text" label="Erreur" error="Caractère interdit" />
        <McInput v-model="s.area" label="Texte" :rows="3" />
        <McCoords v-model="s.coords" label="Origine" />
        <McField label="McField seul"><span>contenu libre</span></McField>

        <h3>McSelect, McItemPicker</h3>
        <McSelect v-model="s.sel" label="Mode" :options="[{ label: 'Une seule fois', value: 'once' }, { label: 'Répétable', value: 'rep' }]" />
        <McItemPicker v-model="s.item" label="Item" />

        <h3>McSwitch, McCheckbox, McSegmented, McSlider</h3>
        <McSwitch v-model="s.sw" label="Appliquer tout de suite" />
        <McCheckbox v-model="s.chk" label="Case à cocher" />
        <McSegmented v-model="s.seg" aria-label="Choix" :options="[{ label: 'A', value: 'a' }, { label: 'B', value: 'b' }, { label: 'C', value: 'c' }]" />
        <McSlider v-model="s.slider" label="Volume" />

        <h3>McTabs, McSection</h3>
        <McTabs v-model="s.tab" :tabs="tabs">
          <template #recipe>
            <McSection v-model:open="s.open" title="Critère" summary="inventaire">
              <div class="insp"><label>Quand</label><McSelect v-model="s.sel" :options="['once', 'rep']" /></div>
            </McSection>
            <McSection title="Conditions avancées" summary="NBT, état, enchantements">…</McSection>
            <McSection title="Récompenses" summary="50 XP · 1 recette">…</McSection>
          </template>
          <template #adv>Progrès</template>
          <template #cut>Cinématique</template>
        </McTabs>

        <h3>McList, McTree, McTable</h3>
        <McList>
          <McRow group icon="expand_more">Le Temple Oublié</McRow>
          <McRow :level="2" icon="dataset" kind="k-adv" :selected="s.row === 'entrer'" @click="s.row = 'entrer'">Entrer dans le temple</McRow>
          <McRow :level="3" icon="dataset" kind="k-adv" dirty dirty-label="modifié, pas encore en jeu" :selected="s.row === 'trouver'" @click="s.row = 'trouver'">Trouver le trésor</McRow>
          <McRow :level="2" icon="dataset" kind="k-adv" :meta="3">Survivre au piège</McRow>
        </McList>
        <McTree v-model="s.tree" v-model:expanded="s.expanded" :items="tree" />
        <McTable :columns="columns" :rows="rows" row-key="name" :selected="s.zone" @select="s.zone = $event.name">
          <template #cell-mode="{ row }"><span class="mc-chip" :class="{ once: row.mode !== 'répétable' }">{{ row.mode }}</span></template>
        </McTable>

        <h3>McMenu, McTooltip</h3>
        <div class="row gap-2 items-center">
          <McMenu :items="menu" @select="last = $event"><McButton label="Clic droit ici" /></McMenu>
          <McMenu type="dropdown" :items="menu" @select="last = $event"><McButton icon="more_horiz" aria-label="Menu" /></McMenu>
          <McTooltip text="Annuler" shortcut="Ctrl Z"><McButton icon="undo" aria-label="Annuler" /></McTooltip>
          <code>{{ last }}</code>
        </div>

        <h3>McDialog, McToast, McCallout, McEmpty</h3>
        <div class="row gap-2">
          <McButton label="Dialog" @click="s.dialog = true" />
          <McButton label="Toast info" @click="toast.info('piege_fleches supprimé', { action: undo })" />
          <McButton label="Toast erreur" @click="toast.error('Écriture impossible : mapcraft.yaml est en lecture seule.')" />
        </div>
        <McCallout variant="warn" title="2 changements pas encore en jeu">Génère le datapack, puis tape /reload en jeu.</McCallout>
        <McCallout variant="info">Information.</McCallout>
        <McCallout variant="danger" title="Erreur">Quelque chose a échoué.</McCallout>
        <McEmpty icon="select_all" title="Aucun déclencheur">
          Une zone qui lance une action quand un joueur y entre.
          <template #action><McButton variant="primary" :size="24" icon="add" label="Nouveau déclencheur" /></template>
        </McEmpty>

        <h3>McSplitter</h3>
        <div class="split-demo">
          <McSplitter direction="horizontal">
            <McSplitterPanel :default-size="30" :min-size="15"><div class="p-2">Liste</div></McSplitterPanel>
            <McSplitterHandle />
            <McSplitterPanel :default-size="70"><div class="p-2">Canevas</div></McSplitterPanel>
          </McSplitter>
        </div>
      </div>
    </div>

    <!-- Popups are portaled to body: they follow the OS theme, not the pane. -->
    <McDialog v-model:open="s.dialog" title="Nouvelle recette">
      <McInput v-model="s.text" label="Nom" mono />
      <template #footer>
        <McButton variant="ghost" label="Annuler" @click="s.dialog = false" />
        <McButton variant="primary" label="Créer" @click="s.dialog = false" />
      </template>
    </McDialog>
  </main>
</template>

<style scoped>
.dev{padding:16px;display:grid;gap:12px}
.duo{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,460px),1fr));gap:12px}
.pane{background:var(--bg-panel);color:var(--text);border:1px solid var(--border);border-radius:var(--r-pop);padding:16px;display:grid;gap:14px;align-content:start;font:400 var(--fs-base)/1.45 var(--font-ui);min-width:0}
.tag{font:500 11px/1 var(--font-mono);color:var(--text-faint);letter-spacing:.06em}
h3{margin:8px 0 0;font:600 var(--fs-base)/1 var(--font-ui);color:var(--text-muted)}
.split-demo{height:100px;border:1px solid var(--border);border-radius:var(--r-control);overflow:hidden}
</style>
