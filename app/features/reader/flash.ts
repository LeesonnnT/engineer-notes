/** 亮一下再淡掉，跳过来时一眼就能找到。strength 是颜色深浅，0 到 100。正亮着又要亮的，从头来，不叠加。 */
export function flash(element: HTMLElement | null | undefined, strength: number) {
  const color = `color-mix(in srgb, var(--accent) ${strength}%, transparent)`
  element?.getAnimations().find(a => a.id === 'flash')?.cancel()
  element?.animate(
    // 阴影和底色同色，看起来就是往外多铺了一圈，文字不贴边，又不占地方。
    { backgroundColor: [color, 'transparent'], boxShadow: [`0 0 0 .375rem ${color}`, '0 0 0 .375rem transparent'], borderRadius: ['.125rem', '.125rem'] },
    { id: 'flash', duration: 1800, easing: 'ease-in' },
  )
}

/** 地址里 # 后面指的那个小节。 */
export const headingOf = (hash: string) => document.getElementById(decodeURIComponent(hash.slice(1)))
