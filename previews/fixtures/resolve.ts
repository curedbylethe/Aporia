// Aporia / Lacuna
interface Theme { name: string; edition: 'paper' | 'ink'; }
const themes: Theme[] = [
  { name: 'Lacuna Paper', edition: 'paper' },
  { name: 'Lacuna Ink', edition: 'ink' },
];
function resolve(edition: Theme['edition'], limit = 2) {
  return themes
    .filter(theme => theme.edition === edition)
    .slice(0, limit);
}
