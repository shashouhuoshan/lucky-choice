import { CLAIM_PERIOD_DAYS, TAX_RULE } from '../rules/games';

/** The five mandatory statements, shown in the persistent footer of every page. */
export const STATEMENTS: string[] = [
  '本应用不销售彩票，不提供投注、充值、兑奖服务；购彩请到线下实体店。',
  '开奖为独立随机事件，历史数据不能预测未来结果。',
  '未满 18 周岁不得购买彩票及兑奖。',
  '返奖率约 50%–73%，数学期望为负，理性购彩、量力而行。',
  '倍数只改变中奖后的金额，不改变中奖概率。',
];

export const DISCLAIMER = [
  '本应用是号码生成、组合计算与信息展示工具，不构成任何投注建议，也不是法律意见。',
  '彩票各彩种返奖率普遍在 50%–73% 之间，数学期望为负，属娱乐消费而非投资。开奖完全随机，不存在可预测中奖的方法。',
  '规则可能随时调整，请以中国福彩网、中国体彩网及财政部最新公告为准。',
  '请警惕“预测软件”“内部号码”“网络售彩”等骗局。',
];

export const SIMULATED_LABEL = '模拟试算';
export const STATS_LABEL = '历史统计，不代表未来';

export const TAX_TEXT = `同一个人在同一期、同一游戏的全部奖金合并为一次中奖收入：不超过 ${TAX_RULE.threshold.toLocaleString('zh-CN')} 元暂免个人所得税；超过 ${TAX_RULE.threshold.toLocaleString('zh-CN')} 元的，按全额的 ${Math.round(TAX_RULE.rate * 100)}% 计征。单次兑付超过 ${TAX_RULE.realNameRegistrationThreshold.toLocaleString('zh-CN')} 元须登记实名信息。兑奖期限为自开奖之日起 ${CLAIM_PERIOD_DAYS} 个自然日，逾期视为弃奖。`;
