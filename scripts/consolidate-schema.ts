/**
 * Schema 合并脚本
 *
 * 将所有 schema-*.sql 文件（schema-all.sql 除外）按文件名排序合并，
 * 输出到 schema-all.sql。开发过程中各模块的建表语句分散在独立的
 * schema-{模块}.sql 文件中，运行此脚本可生成最终的完整 Schema 文件。
 *
 * 使用方式：
 *   npx tsx scripts/consolidate-schema.ts
 */

import { readFileSync, writeFileSync, readdirSync } from 'fs'
import { join } from 'path'

const PROJECT_ROOT = process.cwd()

function consolidateSchemas() {
  const files = readdirSync(PROJECT_ROOT).filter(
    (f) => f.endsWith('.sql') && f !== 'schema-all.sql' && (f === 'schema.sql' || f.startsWith('schema-'))
  )

  // 按文件名排序，确保 schema.sql 始终排第一，其余按字母顺序
  files.sort((a, b) => {
    if (a === 'schema.sql') return -1
    if (b === 'schema.sql') return 1
    return a.localeCompare(b)
  })

  console.log(`发现 ${files.length} 个 Schema 文件待合并:`)
  files.forEach((f) => console.log(`  - ${f}`))

  const combined = files
    .map((f) => {
      const content = readFileSync(join(PROJECT_ROOT, f), 'utf-8')
      return `-- ====== 来源: ${f} ======\n${content}`
    })
    .join('\n\n')

  const header = `-- =====================================================
-- 完整 Schema（自动生成，请勿手动编辑）
-- 生成时间: ${new Date().toISOString()}
-- 合并文件: ${files.join(', ')}
-- =====================================================
`

  writeFileSync(join(PROJECT_ROOT, 'schema-all.sql'), header + '\n' + combined, 'utf-8')
  console.log(`\n✓ 已生成 schema-all.sql（共 ${files.length} 个文件）`)
}

consolidateSchemas()
