import type {GuideLocale} from './guides';

type WiringCopy = {
  footer: string;
  print: string;
  module: string;
  supply: string;
  controller: string;
  isolated: string;
  oneLock: string;
  unchanged: string;
  terminals: string;
};

export const wiringCopy: Record<GuideLocale, WiringCopy> = {
  en: {footer: 'Fitliner Box installation guide', print: 'Print diagrams / save as PDF', module: 'Fitliner module', supply: 'Fitliner power supply', controller: 'Existing card controller', isolated: 'Insulate separately', oneLock: 'Choose only one type of lock', unchanged: 'Keep the existing card reader, lock and exit wiring unchanged.', terminals: 'Terminal labels on the Fitliner power supply'},
  sk: {footer: 'Návod na zapojenie Fitliner Boxu', print: 'Vytlačiť schémy / uložiť PDF', module: 'Modul Fitliner', supply: 'Zdroj Fitliner', controller: 'Existujúci kartový kontrolér', isolated: 'Samostatne zaizolovať', oneLock: 'Vyberte iba jeden typ zámku', unchanged: 'Pôvodnú čítačku kariet, zámok a odchodové zapojenie ponechajte bez zmeny.', terminals: 'Označenia svoriek na zdroji Fitliner'},
  de: {footer: 'Fitliner Box – Anschlussanleitung', print: 'Schaltbilder drucken / als PDF speichern', module: 'Fitliner-Modul', supply: 'Fitliner-Netzteil', controller: 'Vorhandener Kartencontroller', isolated: 'Einzeln isolieren', oneLock: 'Nur einen Schlosstyp wählen', unchanged: 'Vorhandenen Kartenleser, Schloss und Ausgangsverdrahtung unverändert lassen.', terminals: 'Klemmenbezeichnungen am Fitliner-Netzteil'},
  es: {footer: 'Guía de instalación de Fitliner Box', print: 'Imprimir esquemas / guardar PDF', module: 'Módulo Fitliner', supply: 'Fuente Fitliner', controller: 'Controlador de tarjetas existente', isolated: 'Aislar por separado', oneLock: 'Elegir un solo tipo de cerradura', unchanged: 'Mantén sin cambios el lector, la cerradura y el cableado de salida existentes.', terminals: 'Bornes de la fuente Fitliner'},
  fr: {footer: 'Guide de raccordement de Fitliner Box', print: 'Imprimer les schémas / enregistrer en PDF', module: 'Module Fitliner', supply: 'Alimentation Fitliner', controller: 'Contrôleur de badges existant', isolated: 'Isoler séparément', oneLock: 'Choisir un seul type de serrure', unchanged: 'Conservez le lecteur, la serrure et le câblage de sortie existants sans modification.', terminals: 'Repères des bornes de l’alimentation Fitliner'},
  'zh-Hans': {footer: 'Fitliner Box 安装接线指南', print: '打印接线图 / 保存为 PDF', module: 'Fitliner 模块', supply: 'Fitliner 电源', controller: '现有刷卡控制器', isolated: '单独绝缘', oneLock: '只选择一种门锁', unchanged: '保持原有读卡器、门锁和出门按钮接线不变。', terminals: 'Fitliner 电源端子标识'},
  pl: {footer: 'Instrukcja podłączenia Fitliner Box', print: 'Drukuj schematy / zapisz PDF', module: 'Moduł Fitliner', supply: 'Zasilacz Fitliner', controller: 'Istniejący kontroler kart', isolated: 'Zaizoluj osobno', oneLock: 'Wybierz tylko jeden typ zamka', unchanged: 'Pozostaw istniejący czytnik, zamek i okablowanie wyjścia bez zmian.', terminals: 'Oznaczenia zacisków zasilacza Fitliner'},
  hu: {footer: 'Fitliner Box bekötési útmutató', print: 'Rajzok nyomtatása / mentés PDF-ként', module: 'Fitliner modul', supply: 'Fitliner tápegység', controller: 'Meglévő kártyás vezérlő', isolated: 'Külön szigeteld', oneLock: 'Csak egy zártípust válassz', unchanged: 'A meglévő olvasó, zár és kilépőgomb vezetékezése maradjon változatlan.', terminals: 'A Fitliner tápegység kapocsjelölései'},
};

export function wiringGuidePath(locale: GuideLocale) {
  return `/${locale}/guides/gym-door-access-wiring`;
}
