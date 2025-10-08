import {
  ConfigurationChangeEvent,
  ConfigurationTarget,
  Disposable,
  ExtensionContext,
  TextEditorRevealType,
  l10n,
  commands as vsCodeCommands,
  window,
  workspace as vscWorkspace,
  Range,
  Selection,
  WorkspaceConfiguration,
  QuickPickItem,
  QuickPickItemKind,
  ThemeIcon,
} from 'vscode'

import ValueType from '@type/option-value'
import { makeCommandId } from '@/lib/utils'
import SettingDefinition from '@type/setting-definition'
import RawSettingDefinition from '@type/raw-setting-definition'
import ConfigurationInspection from '@type/configuration-inspection'
import SettingOptionDefinition from '@type/setting-option-definition'
import {
  DefinitionQuickPickItem,
  NavigateQuickPickItem,
  OptionQuickPickItem,
} from '@type/pick-item'
import { DEFAULT_CONFIG_DEFINITIONS, EXTENSION_ID } from '@lib/constants'
import {
  CONFIG_SECTION,
  CONFIG_SETTING_DEFINITIONS,
  CONFIGURATION_NAME,
  EXTENSION_NAME,
} from '@lib/constants'
import {
  areValuesEquivalent,
  coerceToMatchSample,
  extractRawDefinitions,
  normalizeDefinition,
  normalizeOptionValue,
} from '@/lib/utils'
import NotificationCenter from './notification-center'

// Uzantının temel işlevlerini yönetir ve VSCode'un yapılandırma değişikliklerini izler.
export default class ExtensionManager implements Disposable {
  public static readonly CID_SHOW_QUICKY_PICKER = makeCommandId('showPicker')

  private settings: SettingDefinition[]
  private keysToObserve: Set<string>

  private needsReload: boolean
  private disposed: boolean

  // Promise for reload. We need to store it because we want to wait for the reload to complete before updating the context values.
  private reloadPromise: Promise<void> | undefined

  constructor(private readonly extensionContext: ExtensionContext) {
    this.settings = []
    this.keysToObserve = new Set<string>()
    this.needsReload = true
    this.disposed = false
  }

  public async init(): Promise<void> {
    // We don't need to restore defaults if the user has already set some values or values is valid.
    const configuration = vscWorkspace.getConfiguration(EXTENSION_ID)
    const inspect = configuration.inspect<RawSettingDefinition[]>(CONFIG_SETTING_DEFINITIONS)

    if (
      inspect &&
      !(
        inspect.workspaceFolderValue !== undefined ||
        inspect.workspaceFolderLanguageValue !== undefined ||
        inspect.workspaceValue !== undefined ||
        inspect.workspaceLanguageValue !== undefined ||
        inspect.globalValue !== undefined ||
        inspect.globalLanguageValue !== undefined
      )
    ) {
      await this.initWithDefaults({
        sectionName: CONFIG_SETTING_DEFINITIONS,
        initialValues: DEFAULT_CONFIG_DEFINITIONS,
      })
    }

    await this.reload()

    const commandDisposable = vsCodeCommands.registerCommand(
      ExtensionManager.CID_SHOW_QUICKY_PICKER,
      async () => {
        await this.reloadIfNeeded()
        if (this.settings.length === 0) {
          void window.showInformationMessage(l10n.t('No settings available to display.'))
          return
        }
        await void this.presentPicker()
      },
    )

    this.extensionContext.subscriptions.push(commandDisposable)
    await this.updateContext()
  }

  /**
   * VS Code API'si `ExtensionContext.subscriptions.push()` içinde yalnızca `Disposable` interface/protocol'üne uygun bir tür kabul ettiği için ve uzantı devre dışı bırakıldığında `dispose()` çağrısının otomatik tetiklenmesi gerektiğinden bu arayüz uygulanır.
   */
  dispose(): any {
    NotificationCenter.shared.message(`${this.disposed}`)
    if (this.disposed) return
    this.disposed = true
  }

  /**
   * Aktivasyon sonrası yapılandırmadaki değişikliği tanımlayan eventi ele alır.
   * @param event Yapılandırmadaki değişikliği tanımlayan event.
   */
  public async configurationDidChange(event: ConfigurationChangeEvent): Promise<void> {
    if (event.affectsConfiguration(CONFIGURATION_NAME)) {
      this.needsReload = true
      await this.reload()
      await this.updateContext()
      return
    }

    if (this.keysToObserve.size === 0) return

    for (const id of this.keysToObserve) {
      if (event.affectsConfiguration(id)) {
        await this.updateContext()
        break
      }
    }
  }

  private async setContextValue(contextKey: string, value: unknown): Promise<void> {
    await vsCodeCommands.executeCommand('setContext', contextKey, value)
  }

  public async updateContext(): Promise<void> {
    await this.reloadIfNeeded()

    const configuration = vscWorkspace.getConfiguration()
    const promises: Promise<void>[] = []

    for (const definition of this.settings) {
      const inspect = configuration.inspect<unknown>(definition.id)
      const currentValue = this.currentValueFor(definition, configuration, inspect)
      NotificationCenter.shared.message(
        l10n.t(
          '[{0}] Updating context value for {1} ({2}): {3}',
          EXTENSION_NAME,
          definition.id,
          definition.contextKey,
          currentValue as string,
        ),
      )
      promises.push(
        (async () => {
          await vsCodeCommands.executeCommand('setContext', definition.contextKey, currentValue)
        })(),
      )

      for (const option of definition.options) {
        const optionValue = this.coerceOptionValue(option.rawValue, inspect)
        const matches = areValuesEquivalent(currentValue, optionValue)
        promises.push(
          (async () => {
            await vsCodeCommands.executeCommand(
              'setContext',
              definition.contextKey + '.is.' + option.contextValueKey,
              matches,
            )
          })(),
        )
      }
    }

    await Promise.all(promises)
  }

  private async reload(): Promise<void> {
    this.reloadPromise = this.reloadNow()
    try {
      await this.reloadPromise
    } finally {
      this.reloadPromise = undefined
    }
  }

  private async reloadIfNeeded(): Promise<void> {
    if (!this.needsReload) return

    if (this.reloadPromise) {
      await this.reloadPromise
      return
    }
    await this.reload()
  }

  private async reloadNow(): Promise<void> {
    this.needsReload = false

    const definitionsDict = new Map<string, SettingDefinition>()
    for (const rawDefinition of DEFAULT_CONFIG_DEFINITIONS) {
      const normalized = normalizeDefinition(rawDefinition, 'builtin')

      if (normalized) {
        definitionsDict.set(normalized.id, normalized)
      }
    }

    const configuration = vscWorkspace.getConfiguration(CONFIG_SECTION)
    const configuredDefinitions = configuration.get<unknown>(CONFIG_SETTING_DEFINITIONS, [])
    const rawDefinitions = extractRawDefinitions(configuredDefinitions)

    for (const rawDefinition of rawDefinitions) {
      const normalized = normalizeDefinition(rawDefinition, 'settings')
      if (normalized) {
        definitionsDict.set(normalized.id, normalized)
      } else {
        const id =
          typeof rawDefinition === 'object' && rawDefinition && 'id' in rawDefinition
            ? (rawDefinition as RawSettingDefinition).id
            : undefined
        NotificationCenter.shared.message(
          l10n.t('[{0}] Setting definition is invalid (id: {1}).', EXTENSION_NAME, id as string),
        )
      }
    }

    this.settings = Array.from(definitionsDict.values())
    this.keysToObserve = new Set(this.settings.map((definition) => definition.id))
  }

  async initWithDefaults({
    sectionName,
    initialValues,
  }: {
    sectionName: string
    initialValues: RawSettingDefinition[]
  }): Promise<void> {
    const configuration = vscWorkspace.getConfiguration(EXTENSION_ID)
    NotificationCenter.shared.message(
      l10n.t('[{0}] Saving default definitions to user settings.', configuration),
    )
    try {
      await configuration.update(sectionName, initialValues, ConfigurationTarget.Global)
      this.needsReload = true
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      NotificationCenter.shared.message(
        l10n.t(
          '[{0}] Failed to save default definitions to user settings: {1}',
          EXTENSION_NAME,
          message,
        ),
      )
    }
  }

  private currentValueFor(
    definition: SettingDefinition,
    configuration: WorkspaceConfiguration,
    inspect: ConfigurationInspection<unknown> | undefined,
  ): ValueType {
    const current = configuration.get<unknown>(definition.id)
    const normalizedCurrent = normalizeOptionValue(current)
    if (normalizedCurrent !== undefined) {
      return normalizedCurrent
    }

    const coercedDefault = this.coerceOptionValue(definition.defaultOptionValue, inspect)
    const normalizedDefault = normalizeOptionValue(coercedDefault)
    if (normalizedDefault !== undefined) {
      return normalizedDefault
    }

    return definition.options[0]?.rawValue ?? null
  }

  private coerceOptionValue(
    value: ValueType,
    inspect: ConfigurationInspection<unknown> | undefined,
  ): ValueType {
    let sample: unknown = undefined
    if (!inspect) {
      sample = undefined
    }
    if (inspect && inspect.workspaceFolderValue !== undefined) {
      sample = inspect.workspaceFolderValue
    }
    if (inspect && inspect.workspaceValue !== undefined) {
      sample = inspect.workspaceValue
    }
    if (inspect && inspect.globalValue !== undefined) {
      sample = inspect.globalValue
    }
    if (inspect && inspect.defaultValue !== undefined) {
      sample = inspect.defaultValue
    }
    return coerceToMatchSample(value, sample)
  }

  private async presentPicker(pickedDefinition?: SettingDefinition): Promise<void> {
    const configuration = vscWorkspace.getConfiguration()

    if (pickedDefinition) {
      const inspect = configuration.inspect<unknown>(pickedDefinition.id)
      const currentValue = this.currentValueFor(pickedDefinition, configuration, inspect)

      const items: OptionQuickPickItem[] = pickedDefinition.options.map((option) => {
        const optionValue = this.coerceOptionValue(option.rawValue, inspect)
        const isCurrent = areValuesEquivalent(currentValue, optionValue)
        return {
          label: option.label,
          iconPath: isCurrent ? new ThemeIcon('chevron-right') : undefined,
          picked: isCurrent,
          option,
        }
      })

      const selection = await window.showQuickPick(items, {
        placeHolder: pickedDefinition.label,
      })

      if (!selection) {
        return
      }

      const selectedValue = this.coerceOptionValue(selection.option.rawValue, inspect)
      if (areValuesEquivalent(currentValue, selectedValue)) {
        return
      }

      const valueToWrite = this.coerceOptionValue(selection.option.rawValue, inspect)

      await configuration.update(pickedDefinition.id, valueToWrite, ConfigurationTarget.Global)
      await this.updateContext()

      void window.showInformationMessage(
        l10n.t('{0}: {1}', pickedDefinition.label, selection.option.label),
      )
      return
    }

    const definitionItems: DefinitionQuickPickItem[] = this.settings.map((definition) => {
      const inspect = configuration.inspect<unknown>(definition.id)
      const currentValue = this.currentValueFor(definition, configuration, inspect)

      let option: SettingOptionDefinition | undefined = undefined
      for (const _option of definition.options) {
        const optionValue = this.coerceOptionValue(_option.rawValue, inspect)
        if (areValuesEquivalent(currentValue, optionValue)) {
          option = _option
          break
        }
      }

      return {
        label: definition.label,
        description: option
          ? option.label
          : l10n.t('Selected value does not match any defined option'),
        definition,
      }
    })

    if (definitionItems.length === 0) {
      void window.showInformationMessage(l10n.t('No settings available to display.'))
    }

    const goToSettingsItem: NavigateQuickPickItem = {
      label: l10n.t('Open configuration file'),
      quickyNavigate: true,
    }
    const separatorItem: QuickPickItem = {
      label: l10n.t('Jump...'),
      kind: QuickPickItemKind.Separator,
    }

    const items: Array<DefinitionQuickPickItem | NavigateQuickPickItem | QuickPickItem> = [
      ...definitionItems,
      separatorItem,
      goToSettingsItem,
    ]

    const picked = await window.showQuickPick(items, {
      placeHolder: l10n.t('Select the setting you want to update'),
    })

    if (!picked || ('kind' in picked && picked.kind === QuickPickItemKind.Separator)) {
      return
    }

    if ('quickyNavigate' in picked) {
      await this.navigateToSettingsFileIfExists()
      return
    }

    if ('definition' in picked) {
      await this.presentPicker(picked.definition)
      return
    }
  }

  private async navigateToSettingsFileIfExists(): Promise<void> {
    void (await vsCodeCommands.executeCommand('workbench.action.openSettingsJson'))

    const editor = window.activeTextEditor
    if (!editor) return

    const document = editor.document
    const text = document.getText()
    const index = text.indexOf('"quicky.settings"')
    if (index === -1) return

    const position = document.positionAt(index)
    editor.selection = new Selection(position, position)
    const range = new Range(position, position)
    editor.revealRange(range, TextEditorRevealType.AtTop)
    void window.showInformationMessage(
      l10n.t('Add `{0}` to the opened settings file to configure Quicky.', '"quicky.settings"'),
    )
  }
}
