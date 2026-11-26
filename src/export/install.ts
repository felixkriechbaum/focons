export interface InstallStep {
  id: string
  title: string
  apps: string
  file: string
  steps: string[]
  code?: string
}

export function installSteps(base: string): InstallStep[] {
  return [
    {
      id: 'gnome',
      title: 'GNOME Files / Nemo / Caja',
      apps: 'Linux (GVfs-Metadaten)',
      file: `${base}.svg oder ${base}-256.png`,
      steps: [
        'Icon an einen festen Ort legen, z. B. ~/.local/share/icons/custom/.',
        'Ordner → Rechtsklick → Eigenschaften → auf das Icon klicken und Datei wählen (Nemo/Caja), oder per Terminal:',
      ],
      code: `gio set "/pfad/zum/Ordner" metadata::custom-icon "file://$HOME/.local/share/icons/custom/${base}.svg"\n# zurücksetzen:\ngio set -t unset "/pfad/zum/Ordner" metadata::custom-icon`,
    },
    {
      id: 'dolphin',
      title: 'KDE Dolphin',
      apps: 'Linux (KDE Plasma)',
      file: `${base}.svg oder ${base}-256.png`,
      steps: [
        'Ordner → Rechtsklick → Eigenschaften → auf das Icon klicken → „Durchsuchen…“ und Datei wählen.',
        'Alternativ eine .directory-Datei im Ordner anlegen:',
      ],
      code: `[Desktop Entry]\nIcon=/home/<user>/.local/share/icons/custom/${base}.svg`,
    },
    {
      id: 'windows',
      title: 'Windows Explorer',
      apps: 'Windows 10/11',
      file: `${base}.ico`,
      steps: [
        'Ordner → Rechtsklick → Eigenschaften → Anpassen → „Anderes Symbol…“ → .ico wählen.',
        'Oder desktop.ini im Ordner (danach Ordner mit „attrib +r Ordner“ als Systemordner markieren):',
      ],
      code: `[.ShellClassInfo]\nIconResource=C:\\Icons\\${base}.ico,0`,
    },
    {
      id: 'macos',
      title: 'macOS Finder',
      apps: 'macOS',
      file: `${base}.icns oder ${base}-1024.png`,
      steps: [
        'Icon-Datei in Vorschau öffnen → ⌘A → ⌘C.',
        'Ordner auswählen → ⌘I (Informationen) → oben links auf das kleine Ordner-Icon klicken → ⌘V.',
      ],
    },
  ]
}

export function installGuide(base: string): string {
  return (
    `# Ordner-Icon installieren\n\nErstellt mit focons.\n\n` +
    installSteps(base)
      .map(
        (s) =>
          `## ${s.title}\n_${s.apps} · Datei: ${s.file}_\n\n${s.steps.map((x, i) => `${i + 1}. ${x}`).join('\n')}\n` +
          (s.code ? `\n\`\`\`\n${s.code}\n\`\`\`\n` : ''),
      )
      .join('\n')
  )
}
