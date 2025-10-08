import type { ExtensionContext } from 'vscode'
import { window, workspace } from 'vscode'
import ExtensionManager from './manager'
import { EXTENSION_NAME } from './lib/constants'
import NotificationCenter from './notification-center'

/**
 * Eklentinin giriş noktası.
 * Modüler yapıya ayrılmış sınıf ve yardımcıları
 * buradan içe aktarılır, komutlar kaydedilir.
 */
export async function activate(context: ExtensionContext): Promise<void> {
  const outputChannel = window.createOutputChannel(EXTENSION_NAME)
  context.subscriptions.push(outputChannel)
  NotificationCenter.shared.setDelegate(outputChannel)
  NotificationCenter.shared.message(
    `${EXTENSION_NAME} için notification center aktif hale getirildi.`,
  )
  const manager = new ExtensionManager(context)
  NotificationCenter.shared.message(`${EXTENSION_NAME} için extension manager örneği oluşturuldu.`)
  context.subscriptions.push(manager)
  NotificationCenter.shared.message(
    `${EXTENSION_NAME} için extension manager örneği context'e kaydedildi.`,
  )

  await void manager.init()

  NotificationCenter.shared.message(`${EXTENSION_NAME} için extension manager başlatıldı.`)

  /**
   * @summary `onDidChangeConfiguration` komutunu kaydeder.
   * @description `onDidChangeConfiguration` komutu, konfigürasyon değiştiğinde çağrılır.
   */
  const configurationListener = workspace.onDidChangeConfiguration(async (event) => {
    NotificationCenter.shared.message(`${EXTENSION_NAME} için configuration değişti.`)
    await manager.configurationDidChange(event)
  })
  NotificationCenter.shared.message(`${EXTENSION_NAME} için configuration listener kaydedildi.`)

  context.subscriptions.push(configurationListener)
  NotificationCenter.shared.message(
    `${EXTENSION_NAME} için configuration listener context'e kaydedildi.`,
  )
  /** Aktivasyon sonu */
}

/**
 * @summary `deactivate` komutunu kaydeder.
 * @description `deactivate` komutu, eklentiyi devre dışı bırakır. Bu fonksiyon çağrıldığında eklenti devre dışı bırakılır.
 */
export function deactivate() {
  // Eklenti devre dışı bırakıldığında yapılacak işlemler.
  NotificationCenter.shared.message(`${EXTENSION_NAME} için eklenti devre dışı bırakıldı.`)
}
