/**
 * 拼音搜索工具
 * 支持模糊搜索、全拼搜索、拼音首字母搜索
 */

// 拼音映射表（常用汉字）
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
  '菜': 'cai', '按': 'an', '钮': 'niu', '操': 'cao', '作': 'zuo',
  '审': 'shen', '批': 'pi', '核': 'he', '通': 'tong', '过': 'guo',
  '拒': 'ju', '绝': 'jue', '驳': 'bo', '回': 'hui', '提': 'ti',
  '交': 'jiao', '保': 'bao', '发': 'fa', '布': 'bu', '上': 'shang',
  '下': 'xia', '架': 'jia', '启': 'qi', '禁': 'jin', '开': 'kai',
  '关': 'guan', '是': 'shi', '否': 'fou', '有': 'you', '无': 'wu',
  '图': 'tu', '片': 'pian', '文': 'wen', '件': 'jian', '附': 'fu',
  '头': 'tou', '像': 'xiang', '性': 'xing', '男': 'nan', '女': 'nv',
  '身': 'shen', '份': 'fen', '证': 'zheng', '银': 'yin', '行': 'xing',
  '卡': 'ka', '账': 'zhang', '密': 'mi', '登': 'deng', '录': 'lu',
  '退': 'tui', '出': 'chu', '入': 'ru', '口': 'kou', '客': 'ke',
  '供': 'gong', '应': 'ying', '联': 'lian', '系': 'xi', '公': 'gong',
  '司': 'si', '企': 'qi', '业': 'ye', '工': 'gong', '厂': 'chang',
  '仓': 'cang', '物': 'wu', '流': 'liu', '运': 'yun', '输': 'shu',
  '配': 'pei', '送': 'song', '收': 'shou', '货': 'huo', '快': 'kuai',
  '递': 'di', '省': 'sheng', '市': 'shi', '区': 'qu', '县': 'xian',
  '街': 'jie', '道': 'dao', '详': 'xiang', '细': 'xi', '政': 'zheng',
  '规': 'gui', '则': 'ze', '条': 'tiao', '款': 'kuan', '协': 'xie',
  '议': 'yi', '同': 'tong', '租': 'zu', '借': 'jie', '还': 'huan',
  '到': 'dao', '逾': 'yu', '罚': 'fa', '息': 'xi', '利': 'li',
  '率': 'lv', '本': 'ben', '贷': 'dai', '申': 'shen', '请': 'qing',
  '理': 'li', '由': 'you', '原': 'yuan', '因': 'yin', '结': 'jie',
  '果': 'guo', '进': 'jin', '度': 'du', '百': 'bai', '分': 'fen',
  '比': 'bi', '完': 'wan', '成': 'cheng', '未': 'wei', '待': 'dai',
  '处': 'chu', '已': 'yi', '料': 'liao', '大': 'da', '小': 'xiao',
  '中': 'zhong', '高': 'gao', '低': 'di', '左': 'zuo', '右': 'you',
  '前': 'qian', '后': 'hou', '辅': 'fu', '主': 'zhu', '次': 'ci',
  '第': 'di', '个': 'ge', '只': 'zhi', '台': 'tai', '套': 'tao',
  '块': 'kuai', '张': 'zhang', '把': 'ba',
  '支': 'zhi', '根': 'gen', '米': 'mi', '尺': 'chi',
  '寸': 'cun', '克': 'ke', '斤': 'jin', '两': 'liang', '吨': 'dun',
  '升': 'sheng', '毫': 'hao', '厘': 'li', '平': 'ping', '方': 'fang',
  '立': 'li', '面': 'mian', '宽': 'kuan', '幅': 'fu', '长': 'chang',
  '短': 'duan', '厚': 'hou', '薄': 'bao', '轻': 'qing', '重': 'zhong',
  '硬': 'ying', '软': 'ruan', '冷': 'leng', '热': 're', '干': 'gan',
  '湿': 'shi', '亮': 'liang', '暗': 'an', '深': 'shen', '浅': 'qian',
  '粗': 'cu', '纯': 'chun', '杂': 'za', '混': 'hun', '满': 'man',
  '空': 'kong', '全': 'quan', '半': 'ban', '多': 'duo', '少': 'shao',
  '网': 'wang', '纱': 'sha', '线': 'xian', '丝': 'si',
  '棉': 'mian', '麻': 'ma', '毛': 'mao', '绒': 'rong', '皮': 'pi',
  '革': 'ge', '胶': 'jiao', '塑': 'su', '属': 'shu',
  '钢': 'gang', '铁': 'tie', '铜': 'tong', '铝': 'lv', '锌': 'xin',
  '镍': 'nie', '锡': 'xi', '铅': 'qian', '木': 'mu', '竹': 'zhu',
  '石': 'shi', '玻': 'bo', '璃': 'li', '瓷': 'ci', '陶': 'tao',
  '红': 'hong', '黄': 'huang', '蓝': 'lan', '绿': 'lv', '白': 'bai',
  '黑': 'hei', '灰': 'hui', '紫': 'zi', '粉': 'fen', '橙': 'cheng',
  '棕': 'zong', '褐': 'he', '青': 'qing', '透': 'tou', '染': 'ran',
  '印': 'yin', '绣': 'xiu', '针': 'zhen',
  '纺': 'fang', '缝': 'feng', '扣': 'kou', '拉': 'la', '链': 'lian',
  '带': 'dai', '绳': 'sheng', '扎': 'za', '捆': 'kun', '包': 'bao',
  '装': 'zhuang', '盒': 'he', '袋': 'dai', '桶': 'tong',
  '瓶': 'ping', '罐': 'guan', '盘': 'pan', '碗': 'wan', '杯': 'bei',
}

/**
 * 获取汉字的拼音
 */
export function getPinyin(char: string): string {
  return PINYIN_MAP[char] || '';
}

/**
 * 获取汉字的拼音首字母
 */
export function getPinyinInitial(char: string): string {
  const pinyin = PINYIN_MAP[char];
  return pinyin ? pinyin.charAt(0) : '';
}

/**
 * 将字符串转换为全拼
 */
export function toFullPinyin(str: string): string {
  if (!str) return '';
  let result = '';
  for (const char of str) {
    const pinyin = PINYIN_MAP[char];
    if (pinyin) {
      result += pinyin;
    } else if (/[a-zA-Z0-9]/.test(char)) {
      result += char.toLowerCase();
    }
  }
  return result;
}

/**
 * 将字符串转换为拼音首字母
 */
export function toPinyinInitials(str: string): string {
  if (!str) return '';
  let result = '';
  for (const char of str) {
    const pinyin = PINYIN_MAP[char];
    if (pinyin) {
      result += pinyin.charAt(0);
    } else if (/[a-zA-Z0-9]/.test(char)) {
      result += char.toLowerCase();
    }
  }
  return result;
}

/**
 * 拼音搜索匹配函数
 * 支持：模糊匹配、全拼匹配、首字母匹配
 * @param text 要搜索的文本
 * @param keyword 搜索关键字
 * @returns 是否匹配
 */
export function pinyinMatch(text: string, keyword: string): boolean {
  if (!text || !keyword) return !keyword;

  const lowerText = text.toLowerCase();
  const lowerKeyword = keyword.toLowerCase();

  // 1. 直接包含匹配（原文模糊搜索）
  if (lowerText.includes(lowerKeyword)) {
    return true;
  }

  // 2. 全拼匹配
  const fullPinyin = toFullPinyin(text);
  if (fullPinyin.includes(lowerKeyword)) {
    return true;
  }

  // 3. 首字母匹配
  const initials = toPinyinInitials(text);
  if (initials.includes(lowerKeyword)) {
    return true;
  }

  return false;
}

/**
 * 创建 Ant Design Select 组件的 filterOption 函数
 * 支持拼音搜索
 */
export function createPinyinFilterOption(labelField?: string) {
  return (input: string, option: any) => {
    const label = labelField
      ? option?.[labelField]
      : (option?.label || option?.name || option?.children || '');
    return pinyinMatch(String(label), input);
  };
}

/**
 * 创建 VxeSelect 组件的 filterMethod 函数
 * 支持拼音搜索
 */
export function createVxePinyinFilterMethod() {
  return (params: { option: any; searchValue: string }) => {
    const { option, searchValue } = params;
    const label = option?.label || option?.name || '';
    return pinyinMatch(String(label), searchValue);
  };
}

export default {
  getPinyin,
  getPinyinInitial,
  toFullPinyin,
  toPinyinInitials,
  pinyinMatch,
  createPinyinFilterOption,
  createVxePinyinFilterMethod,
};
