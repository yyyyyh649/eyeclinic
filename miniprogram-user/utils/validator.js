// 表单验证工具
class Validator {
  constructor() {
    this.rules = {};
  }

  // 添加验证规则
  addRule(name, rule) {
    this.rules[name] = rule;
  }

  // 验证单个字段
  validateField(name, value) {
    const rule = this.rules[name];
    if (!rule) return { valid: true, message: '' };

    if (rule.required && !value) {
      return { valid: false, message: rule.requiredMessage || `${name}不能为空` };
    }

    if (rule.minLength && value.length < rule.minLength) {
      return { valid: false, message: rule.minLengthMessage || `${name}至少${rule.minLength}个字符` };
    }

    if (rule.maxLength && value.length > rule.maxLength) {
      return { valid: false, message: rule.maxLengthMessage || `${name}最多${rule.maxLength}个字符` };
    }

    if (rule.pattern && !rule.pattern.test(value)) {
      return { valid: false, message: rule.patternMessage || `${name}格式不正确` };
    }

    if (rule.custom && !rule.custom(value)) {
      return { valid: false, message: rule.customMessage || `${name}验证失败` };
    }

    return { valid: true, message: '' };
  }

  // 验证整个表单
  validate(formData) {
    const errors = {};
    let isValid = true;

    for (const name in this.rules) {
      const value = formData[name];
      const result = this.validateField(name, value);
      if (!result.valid) {
        errors[name] = result.message;
        isValid = false;
      }
    }

    return { isValid, errors };
  }
}

// 常用验证规则
const commonRules = {
  phone: {
    required: true,
    pattern: /^1[3-9]\d{9}$/,
    patternMessage: '请输入正确的手机号码'
  },
  name: {
    required: true,
    minLength: 2,
    maxLength: 20,
    pattern: /^[一-龥a-zA-Z0-9\s]+$/,
    patternMessage: '姓名只能包含中文、字母、数字和空格'
  },
  email: {
    pattern: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
    patternMessage: '请输入正确的邮箱地址'
  },
  password: {
    required: true,
    minLength: 6,
    maxLength: 20,
    pattern: /^(?=.*[a-zA-Z])(?=.*\d)[a-zA-Z\d]{6,20}$/,
    patternMessage: '密码必须包含字母和数字，长度6-20位'
  }
};

module.exports = { Validator, commonRules };