/**
 * 后端错误信息 → 前端中文映射
 * - 后端已返回中文的错误信息会直接透传
 * - HTTP 标准错误码和英文校验错误会映射为中文
 */

const STATUS_MAP: Record<number, string> = {
  400: '请求参数有误',
  401: '未登录或登录已过期',
  403: '没有权限执行此操作',
  404: '请求的资源不存在',
  409: '资源冲突，可能已存在',
  422: '请求数据校验失败',
  429: '请求过于频繁，请稍后再试',
  500: '服务器内部错误，请稍后重试',
  502: '网关错误',
  503: '服务暂不可用',
};

/** class-validator 常用英文校验提示 → 中文 */
const VALIDATION_MAP: Record<string, string> = {
  'isString': '必须为字符串',
  'isNotEmpty': '不能为空',
  'minLength': '长度不足',
  'maxLength': '长度超出限制',
  'isNumber': '必须为数字',
  'isInt': '必须为整数',
  'isBoolean': '必须为布尔值',
  'isEmail': '邮箱格式不正确',
  'isUrl': '链接格式不正确',
  'isDate': '日期格式不正确',
  'isEnum': '取值不在允许范围内',
  'isArray': '必须为数组',
  'matches': '格式不正确',
  'whitelistValidation': '包含未允许的字段',
};

/**
 * 尝试将 class-validator 的英文错误信息转中文
 */
function translateValidationError(message: string): string {
  // 匹配典型的 class-validator 错误格式
  // 例如: "title must be shorter than or equal to 100 characters"
  // 例如: "username should not be empty"

  for (const [key, cn] of Object.entries(VALIDATION_MAP)) {
    if (message.toLowerCase().includes(key.toLowerCase())) {
      return cn;
    }
  }

  // 通用正则匹配常见模式
  if (/must be shorter than/i.test(message)) return '长度超出限制';
  if (/must be longer than/i.test(message)) return '长度不足';
  if (/should not be empty/i.test(message)) return '不能为空';
  if (/must be a valid/i.test(message)) return '格式不正确';
  if (/must be one of/i.test(message)) return '取值不在允许范围内';
  if (/already exists/i.test(message)) return '资源已存在';
  if (/not found/i.test(message)) return '资源不存在';

  return message;
}

/**
 * 获取友好的中文错误提示
 */
export function getErrorMessage(status: number, serverMessage?: string): string {
  // 后端已返回中文 → 直接使用
  if (serverMessage && /[一-龥]/.test(serverMessage)) {
    return serverMessage;
  }

  // HTTP 状态码映射
  if (STATUS_MAP[status]) {
    return STATUS_MAP[status];
  }

  // class-validator 英文错误 → 中文
  if (serverMessage) {
    return translateValidationError(serverMessage);
  }

  return '请求失败，请稍后重试';
}
