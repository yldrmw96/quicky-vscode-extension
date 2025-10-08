import { OutputChannel } from 'vscode'

class NotificationCenter {
  private static instance: NotificationCenter | null = null
  public delegate: OutputChannel | undefined = undefined
  private constructor() {
    if (NotificationCenter.instance) {
      throw new Error('NotificationCenter already instantiated')
    }
    NotificationCenter.instance = this
    // Private constructor to prevent instantiation
  }

  public static get shared(): NotificationCenter {
    if (!NotificationCenter.instance) {
      NotificationCenter.instance = new NotificationCenter()
    }
    return NotificationCenter.instance
  }

  public setDelegate(delegate: OutputChannel): void {
    this.delegate = delegate
  }

  // MARK: - Public Methods

  public message(message: string): void {
    if (this.delegate) {
      this.delegate.appendLine(message)
    }
  }
}

export default NotificationCenter
