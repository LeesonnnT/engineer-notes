import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createKey } from '../../app/core/sealed-box.ts'

export interface Desk {
  say(text: string): void
  /** 等用户做完，返回输入的内容。 */
  ask(text: string): Promise<string>
  copy(text: string): void
  open(url: string): void
}

/**
 * 一步步带着把密钥放进 GitHub。密钥只进剪贴板，不显示、不写进任何文件，关掉就没有了。
 * repo 形如 LeesonnnT/engineer-notes，需要解锁的笔记放在同名加 -locked 的私有仓库里。
 */
export async function setUpKeys(repo: string, desk: Desk) {
  const secrets = `https://github.com/${repo}/settings/secrets/actions`
  const first = (await desk.ask('第一次设置请直接按回车；只是换一个新密钥，输入 2 再按回车：')).trim() !== '2'
  const total = first ? 4 : 2

  desk.copy(createKey())
  await desk.ask(`\n第 1 步，共 ${total} 步：保存密钥\n  新密钥已经复制好了。先粘贴到密码管理器里存好，它不会再出现第二次。\n  存好后按回车：`)

  desk.open(first ? `${secrets}/new` : secrets)
  await desk.ask(`\n第 2 步，共 ${total} 步：把密钥交给 GitHub\n  浏览器打开了设置页面。${first ? '' : '找到 NOTES_KEY，点右边的铅笔。\n  '}\n  Name    填 NOTES_KEY\n  Secret  粘贴刚才的密钥\n  点绿色按钮保存，然后按回车：`)
  if (!first) {
    desk.copy('')
    desk.say('\n换好了。到 Actions 页面重新部署一次就生效，之后每个浏览器都要用新密钥再解锁一次。')
    return
  }

  const pair = createReadKey()
  desk.copy(pair.lock)
  desk.open(`https://github.com/${repo}-locked/settings/keys/new`)
  await desk.ask('\n第 3 步，共 4 步：允许自动部署读取私有仓库\n  浏览器打开了私有仓库的设置页面，要填的内容已经复制好了。\n  Title  填 部署网站\n  Key    直接粘贴\n  Allow write access 不要勾选，它只需要读\n  点 Add key，然后按回车：')

  desk.copy(pair.key)
  desk.open(`${secrets}/new`)
  await desk.ask('\n第 4 步，共 4 步：把读取用的钥匙交给 GitHub\n  要填的内容已经换成新的，复制好了。\n  Name    填 LOCKED_NOTES_READ_KEY\n  Secret  直接粘贴，有好几行是正常的\n  点 Add secret，然后按回车：')

  desk.copy('')
  desk.say('\n都设置好了。下一次部署后，网站上就能用密钥解锁全部笔记。')
}

/** 只能读一个仓库的钥匙：锁装在私有仓库上，钥匙交给自动部署。 */
function createReadKey(): { lock: string, key: string } {
  const dir = mkdtempSync(join(tmpdir(), 'engineer-notes-'))
  try {
    const file = join(dir, 'key')
    execFileSync('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-C', 'engineer-notes', '-f', file], { stdio: 'ignore' })
    return { lock: readFileSync(`${file}.pub`, 'utf8').trim(), key: readFileSync(file, 'utf8') }
  }
  finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
