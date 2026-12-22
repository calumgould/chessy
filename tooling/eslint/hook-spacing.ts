import { ASTUtils, ESLintUtils } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'

const multilineHooks = new Set([
  'react:useCallback',
  'react:useMemo',
  'react:useEffect',
  'react:useLayoutEffect',
  'react:useInsertionEffect',
])

const hookSpacing = ESLintUtils.RuleCreator.withoutDocs({
  meta: {
    type: 'layout',
    schema: [],
    fixable: 'whitespace',
    messages: { separate: 'Add a blank line between hook sections.' },
  },
  create: (context) => {
    const { sourceCode } = context

    const hookFamily = (call: TSESTree.Expression | null) => {
      if (call?.type !== 'CallExpression') {
        return null
      }

      const { callee } = call
      const identifier = callee.type === 'MemberExpression' ? callee.object : callee

      if (identifier.type !== 'Identifier') {
        return null
      }

      const variable = ASTUtils.findVariable(sourceCode.getScope(call), identifier.name)
      const definition = variable?.defs.find((def) => def.type === 'ImportBinding')

      if (
        !definition ||
        definition.parent.type !== 'ImportDeclaration' ||
        definition.parent.importKind === 'type'
      ) {
        return null
      }

      const specifier = definition.node
      let name: string

      if (callee.type === 'Identifier') {
        name = callee.name

        if (specifier.type === 'ImportSpecifier') {
          if (specifier.importKind === 'type') {
            return null
          }

          const { imported } = specifier
          name = imported.type === 'Identifier' ? imported.name : imported.value
        }
      } else if (
        callee.type === 'MemberExpression' &&
        !callee.computed &&
        callee.property.type === 'Identifier' &&
        specifier.type !== 'ImportSpecifier'
      ) {
        name = callee.property.name
      } else {
        return null
      }

      if (!/^use[A-Z0-9]/.test(name)) {
        return null
      }

      return definition.parent.source.value === 'react' ? `react:${name}` : 'custom'
    }

    const statementFamily = (statement: TSESTree.Statement) => {
      if (statement.type === 'ExpressionStatement') {
        return hookFamily(statement.expression)
      }

      if (statement.type === 'VariableDeclaration') {
        const families = statement.declarations.map((declaration) => hookFamily(declaration.init))
        const [first] = families

        if (first && families.every((family) => family === first)) {
          return first
        }
      }

      return null
    }

    return {
      BlockStatement: ({ body }) => {
        for (const [index, current] of body.entries()) {
          const previous = body[index - 1]

          if (!previous) {
            continue
          }

          const previousFamily = statementFamily(previous)
          const currentFamily = statementFamily(current)

          if (!previousFamily || !currentFamily) {
            continue
          }

          if (previousFamily === currentFamily) {
            const isMultiline =
              previous.loc.start.line !== previous.loc.end.line ||
              current.loc.start.line !== current.loc.end.line

            if (!multilineHooks.has(currentFamily) || !isMultiline) {
              continue
            }
          }

          const comments = sourceCode.getCommentsBefore(current)
          const boundaries = [previous, ...comments, current]
          const hasBlankLine = boundaries.some((node, index) => {
            const before = boundaries[index - 1]

            return before && node.loc.start.line > before.loc.end.line + 1
          })

          if (hasBlankLine) {
            continue
          }

          context.report({
            node: current,
            messageId: 'separate',
            fix: (fixer) => {
              const trailing = comments.findLast(
                (comment) => comment.loc.start.line === previous.loc.end.line
              )
              const anchor = trailing ?? previous
              const newline = sourceCode.text.includes('\r\n') ? '\r\n' : '\n'

              return fixer.insertTextAfter(
                anchor,
                anchor.loc.end.line === current.loc.start.line ? newline.repeat(2) : newline
              )
            },
          })
        }
      },
    }
  },
})

export default hookSpacing
