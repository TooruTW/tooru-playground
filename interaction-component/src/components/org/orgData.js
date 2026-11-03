export const org = {
  id: 'ceo',
  name: '王大明',
  title: '執行長',
  children: [
    {
      id: 'cto',
      name: '李小華',
      title: '技術長',
      children: [
        { id: 'fe', name: '陳怡君', title: '前端主管' },
        { id: 'be', name: '林志明', title: '後端主管' },
        { id: 'qa', name: '張雅婷', title: '品保主管' },
      ],
    },
    {
      id: 'cfo',
      name: '黃建國',
      title: '財務長',
      children: [
        { id: 'acc', name: '吳淑芬', title: '會計經理' },
        { id: 'fin', name: '劉家豪', title: '財務經理' },
      ],
    },
    {
      id: 'coo',
      name: '蔡美玲',
      title: '營運長',
      children: [
        { id: 'cs', name: '鄭宇翔', title: '客服經理' },
        { id: 'ops', name: '許文傑', title: '營運經理' },
      ],
    },
    { id: 'cmo', name: '謝佩珊', title: '行銷長' },
    { id: 'hr', name: '洪國榮', title: '人資長' },
  ],
}
