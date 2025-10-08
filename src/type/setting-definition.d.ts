import SettingOptionDefinition from './setting-option-definition'
import ValueType from './option-value'

interface SettingDefinition {
  // id: string
  // Key of the setting for the configuration.
  // @example "editor.fontSize"
  id: string
  // label: string
  // Title shown in the menu (falls back to the id when omitted).
  // @example "Font Size"
  label: string
  // options: SettingOptionDefinition[]
  // List of selectable values.
  // @example [{ label: "12", value: 12 }, { label: "14", value: 14 }]
  options: SettingOptionDefinition[]
  // defaultOptionValue: ValueType
  // Default value used when the setting has not been defined.
  // @example 12
  defaultOptionValue: ValueType
  // contextKey: string
  // Key of the setting for the context.
  // @example "quicky.setting.editor.fontSize"
  contextKey: string
  // source: string
  // Source of the setting.
  // @example "builtin" or "settings"
  source: string
}

export default SettingDefinition
