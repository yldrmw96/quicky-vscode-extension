import { l10n } from 'vscode'

import RawSettingDefinition from '@type/raw-setting-definition'
import QuickyConfigurationItem from '@/type/setting-schema'

export const EXTENSION_NAME: string = 'Quicky'

export const EXTENSION_ID: string = EXTENSION_NAME.toLowerCase()

export const CONFIG_SECTION: string = EXTENSION_ID.toLowerCase()

export const CONFIG_SETTING_DEFINITIONS: string = 'settings'

export const CONFIGURATION_NAME: string = `${CONFIG_SECTION}.${CONFIG_SETTING_DEFINITIONS}`

export const DEFAULT_CONFIG_DEFINITIONS: RawSettingDefinition[] = [
  {
    id: 'typescript.referencesCodeLens.enabled',
    label: 'Codelens (TypeScript)',
    options: [
      { value: true, label: l10n.t('On') },
      { value: false, label: l10n.t('Off') },
    ],
    defaultOptionValue: true,
  },
  {
    id: 'javascript.referencesCodeLens.enabled',
    label: 'Codelens (JavaScript)',
    options: [
      { value: true, label: l10n.t('On') },
      { value: false, label: l10n.t('Off') },
    ],
    defaultOptionValue: true,
  },
  {
    id: 'window.zoomLevel',
    label: 'zoomLevel',
    options: [
      { value: 0.9, label: l10n.t('100%') },
      { value: 1.0, label: l10n.t('125%') },
      { value: 1.1, label: l10n.t('150%') },
      { value: 1.2, label: l10n.t('175%') },
      { value: 4, label: l10n.t('200%') },
    ],
    defaultOptionValue: 0.9,
  },
]

//  New API Design: Do dont change anything or delete anything. Do not add any new properties. its preparing for 2.0 version.
export const defaultSettingsSchema: QuickyConfigurationItem[] = [
  {
    key: 'typescript.referencesCodeLens.enabled',
    label: l10n.t('TypeScript Reference CodeLens'),
    value: {
      type: 'boolean',
      default: true,
      labels: { true: l10n.t('On'), false: l10n.t('Off') },
      mapping: { true: 'true', false: 'false' },
      allowCustomValue: false, // TODO: when type is boolean, default value is not allowed
    },
  },
]
