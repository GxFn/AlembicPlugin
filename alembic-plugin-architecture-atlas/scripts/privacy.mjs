// 脱敏单行引用，保留相对定位。测试中的模拟个人目录也一并屏蔽。
export function clean(s) {
  return s
    .replace(/(?:127\.0\.0\.1|localhost):\d+/g, '<loopback>')
    .replace(/\/(?:Users|home)\/[^\s"'\x60)]+/g, '<home-path>')
    .replace(/[a-z0-9]{8}-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{12}/gi, '<id>')
    .replace(/(?:sk-|ghp_)[\w-]{18,}/g, '<redacted>');
}
