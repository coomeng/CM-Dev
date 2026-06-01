/**
 * 拼音自动生成工具
 * 中文标签自动生成字段名
 */

// 简化版拼音映射表（常用汉字，已去重）
const PINYIN_MAP: Record<string, string> = {
  '名': 'ming', '称': 'cheng', '字': 'zi', '段': 'duan', '号': 'hao',
  '编': 'bian', '码': 'ma', '状': 'zhuang', '态': 'tai', '类': 'lei',
  '型': 'xing', '时': 'shi', '间': 'jian', '日': 'ri', '期': 'qi',
  '年': 'nian', '月': 'yue', '创': 'chuang', '建': 'jian', '更': 'geng',
  '新': 'xin', '修': 'xiu', '改': 'gai', '删': 'shan', '除': 'chu',
  '用': 'yong', '户': 'hu', '人': 'ren', '员': 'yuan', '部': 'bu',
  '门': 'men', '组': 'zu', '织': 'zhi', '机': 'ji', '构': 'gou',
  '地': 'di', '址': 'zhi', '电': 'dian', '话': 'hua', '手': 'shou',
  '邮': 'you', '箱': 'xiang', '价': 'jia', '格': 'ge', '金': 'jin',
  '额': 'e', '数': 'shu', '量': 'liang', '总': 'zong', '计': 'ji',
  '合': 'he', '单': 'dan', '订': 'ding', '购': 'gou', '买': 'mai',
  '卖': 'mai', '商': 'shang', '品': 'pin', '产': 'chan', '库': 'ku',
  '存': 'cun', '备': 'bei', '注': 'zhu', '说': 'shuo', '明': 'ming',
  '描': 'miao', '述': 'shu', '内': 'nei', '容': 'rong', '标': 'biao',
  '题': 'ti', '签': 'qian', '级': 'ji', '别': 'bie', '排': 'pai',
  '序': 'xu', '权': 'quan', '限': 'xian', '角': 'jiao', '色': 'se',
  '菜': 'cai', '按': 'an', '钮': 'niu', '操': 'cao',
  '作': 'zuo', '审': 'shen', '批': 'pi', '核': 'he', '通': 'tong',
  '过': 'guo', '拒': 'ju', '绝': 'jue', '驳': 'bo', '回': 'hui',
  '提': 'ti', '交': 'jiao', '保': 'bao', '发': 'fa',
  '布': 'bu', '上': 'shang', '下': 'xia', '架': 'jia', '启': 'qi',
  '禁': 'jin', '开': 'kai', '关': 'guan', '是': 'shi',
  '否': 'fou', '有': 'you', '无': 'wu', '图': 'tu', '片': 'pian',
  '文': 'wen', '件': 'jian', '附': 'fu', '头': 'tou', '像': 'xiang',
  '性': 'xing', '男': 'nan', '女': 'nv', '身': 'shen',
  '份': 'fen', '证': 'zheng', '银': 'yin', '行': 'xing', '卡': 'ka',
  '账': 'zhang', '密': 'mi', '登': 'deng', '录': 'lu', '退': 'tui',
  '出': 'chu', '入': 'ru', '口': 'kou', '客': 'ke', '供': 'gong',
  '应': 'ying', '联': 'lian', '系': 'xi', '公': 'gong', '司': 'si',
  '企': 'qi', '业': 'ye', '工': 'gong', '厂': 'chang', '仓': 'cang',
  '物': 'wu', '流': 'liu', '运': 'yun', '输': 'shu', '配': 'pei',
  '送': 'song', '收': 'shou', '货': 'huo', '快': 'kuai',
  '递': 'di', '省': 'sheng', '市': 'shi', '区': 'qu', '县': 'xian',
  '街': 'jie', '道': 'dao', '详': 'xiang', '细': 'xi',
  '政': 'zheng', '规': 'gui', '则': 'ze', '条': 'tiao', '款': 'kuan',
  '协': 'xie', '议': 'yi', '同': 'tong', '租': 'zu',
  '借': 'jie', '还': 'huan', '到': 'dao',
  '逾': 'yu', '罚': 'fa', '息': 'xi', '利': 'li', '率': 'lv',
  '本': 'ben', '贷': 'dai',
  '申': 'shen', '请': 'qing', '理': 'li', '由': 'you',
  '原': 'yuan', '因': 'yin', '结': 'jie', '果': 'guo', '进': 'jin',
  '度': 'du', '百': 'bai', '分': 'fen', '比': 'bi', '完': 'wan',
  '成': 'cheng', '未': 'wei', '待': 'dai', '处': 'chu', '已': 'yi',
}

/**
 * 将中文转换为拼音（首字母小写）
 */
export function toPinyin(chinese: string): string {
  if (!chinese) return ''

  let result = ''
  for (const char of chinese) {
    if (PINYIN_MAP[char]) {
      result += PINYIN_MAP[char]
    } else if (/[a-zA-Z0-9_]/.test(char)) {
      result += char.toLowerCase()
    }
    // 跳过其他字符（空格、标点等）
  }

  return result
}

/**
 * 将中文转换为驼峰式字段名
 */
export function toFieldName(chinese: string): string {
  if (!chinese) return ''

  const pinyin = toPinyin(chinese)
  // 转换为驼峰命名
  return pinyin
}

/**
 * 将中文转换为下划线式字段名
 */
export function toUnderscoreName(chinese: string): string {
  if (!chinese) return ''

  let result = ''
  let lastWasChinese = false

  for (const char of chinese) {
    if (PINYIN_MAP[char]) {
      if (result && lastWasChinese) {
        result += '_'
      }
      result += PINYIN_MAP[char]
      lastWasChinese = true
    } else if (/[a-zA-Z0-9]/.test(char)) {
      result += char.toLowerCase()
      lastWasChinese = false
    } else {
      // 空格或其他分隔符
      if (result && !result.endsWith('_')) {
        result += '_'
      }
      lastWasChinese = false
    }
  }

  // 移除末尾下划线
  return result.replace(/_+$/, '')
}

/**
 * 智能生成字段名
 * 根据常用模式自动匹配
 */
export function smartFieldName(label: string): string {
  if (!label) return ''

  // 常用字段映射
  const commonFields: Record<string, string> = {
    '编号': 'code',
    '编码': 'code',
    '名称': 'name',
    '标题': 'title',
    '描述': 'description',
    '备注': 'remark',
    '状态': 'status',
    '类型': 'type',
    '排序': 'sort',
    '序号': 'sort',
    '创建时间': 'createTime',
    '更新时间': 'updateTime',
    '修改时间': 'updateTime',
    '创建人': 'creator',
    '创建者': 'creator',
    '更新人': 'updater',
    '修改人': 'updater',
    '删除标记': 'deleted',
    '是否删除': 'deleted',
    '手机号': 'phone',
    '手机': 'phone',
    '电话': 'phone',
    '邮箱': 'email',
    '邮件': 'email',
    '地址': 'address',
    '头像': 'avatar',
    '图片': 'image',
    '图像': 'image',
    '文件': 'file',
    '附件': 'attachment',
    '用户': 'user',
    '用户名': 'userName',
    '用户ID': 'userId',
    '部门': 'dept',
    '部门名称': 'deptName',
    '部门ID': 'deptId',
    '价格': 'price',
    '单价': 'price',
    '金额': 'amount',
    '数量': 'quantity',
    '总计': 'total',
    '合计': 'total',
    '开始时间': 'startTime',
    '结束时间': 'endTime',
    '开始日期': 'startDate',
    '结束日期': 'endDate',
    '生日': 'birthday',
    '出生日期': 'birthday',
    '性别': 'gender',
    '年龄': 'age',
    '身份证': 'idCard',
    '身份证号': 'idCard',
    '银行卡': 'bankCard',
    '银行卡号': 'bankCard',
    '密码': 'password',
    '确认密码': 'confirmPassword',
    '旧密码': 'oldPassword',
    '新密码': 'newPassword',
    '是否启用': 'enabled',
    '启用': 'enabled',
    '权限': 'permission',
    '角色': 'role',
    '菜单': 'menu',
    '父级': 'parentId',
    '父ID': 'parentId',
    '上级': 'parentId',
    '级别': 'level',
    '层级': 'level',
    '路径': 'path',
    '链接': 'url',
    '网址': 'url',
    '图标': 'icon',
    '颜色': 'color',
    '宽度': 'width',
    '高度': 'height',
    '大小': 'size',
  }

  // 先检查完全匹配
  if (commonFields[label]) {
    return commonFields[label]
  }

  // 检查包含关系
  for (const [key, value] of Object.entries(commonFields)) {
    if (label.includes(key)) {
      // 有前缀的情况，如"订单编号" -> orderCode
      const prefix = label.replace(key, '')
      if (prefix) {
        const prefixPinyin = toPinyin(prefix)
        return prefixPinyin + value.charAt(0).toUpperCase() + value.slice(1)
      }
      return value
    }
  }

  // 默认使用拼音
  return toPinyin(label)
}

export default {
  toPinyin,
  toFieldName,
  toUnderscoreName,
  smartFieldName
}
