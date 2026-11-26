import { t } from '@/i18n'

export interface InstallStep {
  id: string
  /** short name for tabs */
  tab: string
  title: string
  file: string
  steps: string[]
  code?: string
}

/** How to apply the icon in each file manager, in the current UI language. */
export function installSteps(base: string): InstallStep[] {
  return [
    {
      id: 'gnome',
      tab: 'GNOME',
      title: 'GNOME Files, Nemo, Caja',
      file: `${base}.svg / ${base}-256.png`,
      steps: [t('install.keepFile'), t('install.gnome')],
      code: `gio set "/path/to/folder" metadata::custom-icon "file://$HOME/.local/share/icons/custom/${base}.svg"\n# ${t('install.reset')}\ngio set -t unset "/path/to/folder" metadata::custom-icon`,
    },
    {
      id: 'dolphin',
      tab: 'Dolphin',
      title: 'KDE Dolphin',
      file: `${base}.svg / ${base}-256.png`,
      steps: [t('install.keepFile'), t('install.dolphin'), t('install.dolphinAlt')],
      code: `[Desktop Entry]\nIcon=/home/<user>/.local/share/icons/custom/${base}.svg`,
    },
    {
      id: 'windows',
      tab: 'Windows',
      title: 'Windows Explorer',
      file: `${base}.ico`,
      steps: [t('install.windows'), t('install.windowsAlt')],
      code: `[.ShellClassInfo]\nIconResource=C:\\Icons\\${base}.ico,0`,
    },
    {
      id: 'macos',
      tab: 'macOS',
      title: 'macOS Finder',
      file: `${base}.icns / ${base}-1024.png`,
      steps: [t('install.mac1'), t('install.mac2')],
    },
  ]
}

export function installGuide(base: string): string {
  return (
    `# ${t('install.heading')}\n\n${t('install.madeWith')}\n\n` +
    installSteps(base)
      .map(
        (s) =>
          `## ${s.title}\n\n${t('install.file')}: \`${s.file}\`\n\n${s.steps.map((x, i) => `${i + 1}. ${x}`).join('\n')}\n` +
          (s.code ? `\n\`\`\`\n${s.code}\n\`\`\`\n` : ''),
      )
      .join('\n')
  )
}
