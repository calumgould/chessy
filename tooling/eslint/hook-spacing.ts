import { ASTUtils, ESLintUtils } from '@typescript-eslint/utils'
import type { TSESTree } from '@typescript-eslint/utils'

const hookSpacing = ESLintUtils.RuleCreator.withoutDocs({
  meta: {
    type: 'layout',
    docs: {
      description: 'Separate React hook kinds and multiline React hook blocks',
    },
    schema: [],
    defaultOptions: [] satisfies [],
    fixable: 'whitespace',
    messages: {
      separate: 'Add a blank line between hook sections.',
    },
  },
  create(context) {
    const sourceCode = context.sourceCode

    function hookFamily(call: TSESTree.Expression | null | undefined) {
      if (call?.type !== 'CallExpression') {
        return null
      }

      const callee = call.callee
      let identifier: TSESTree.Expression | undefined

      if (callee.type === 'Identifier') {
        identifier = callee
      } else if (callee.type === 'MemberExpression') {
        identifier = callee.object
      }

      if (identifier?.type !== 'Identifier') {
        return null
      }

      const variable = ASTUtils.findVariable(sourceCode.getScope(call), identifier.name)

      const definition = variable?.defs.find(def => def.type === 'ImportBinding')

      if (
        !definition ||
        definition.parent.type !== 'ImportDeclaration' ||
        definition.parent.importKind === 'type'
      ) {
        return null
      }

      const specifier = definition.node

      if ('importKind' in specifier && specifier.importKind === 'type') {
        return null
      }

      let name: string | undefined

      if (callee.type === 'Identifier') {
        name = callee.name

        if (specifier.type === 'ImportSpecifier') {
          const imported = specifier.imported
          name = imported.type === 'Identifier' ? imported.name : imported.value
        }
      } else if (callee.type === 'MemberExpression' && !callee.computed) {
        if (!['ImportNamespaceSpecifier', 'ImportDefaultSpecifier'].includes(specifier.type)) {
          return null
        }

        name = callee.property.type === 'Identifier' ? callee.property.name : undefined
      }

      if (typeof name !== 'string' || !/^use[A-Z0-9]/.test(name)) {
        return null
      }

      return definition.parent.source.value === 'react' ? `react:${name}` : 'custom'
    }

    function statementFamily(statement: TSESTree.Statement) {
      if (statement.type === 'ExpressionStatement') {
        return hookFamily(statement.expression)
      }

      if (statement.type === 'VariableDeclaration') {
        const families = statement.declarations.map(declaration => hookFamily(declaration.init))

        if (families[0] && families.every(family => family === families[0])) {
          return families[0]
        }
      }

      return null
    }

    return {
      BlockStatement(block) {
        const statements = block.body

        for (let index = 1; index < statements.length; index++) {
          const previous = statements[index - 1]
          const current = statements[index]

          const previousFamily = statementFamily(previous)
          const currentFamily = statementFamily(current)

          if (!previousFamily || !currentFamily) {
            continue
          }

          if (previousFamily === currentFamily) {
            const separatesMultilineHooks = [
              'react:useCallback',
              'react:useMemo',
              'react:useEffect',
              'react:useLayoutEffect',
              'react:useInsertionEffect',
            ].includes(currentFamily)

            const isMultiline =
              previous.loc.start.line !== previous.loc.end.line ||
              current.loc.start.line !== current.loc.end.line

            if (!separatesMultilineHooks || !isMultiline) {
              continue
            }
          }

          const leadingComments = sourceCode.getCommentsBefore(current)

          const comments = leadingComments.filter(comment => comment.range[0] >= previous.range[1])

          const boundaries = [previous, ...comments, current]

          const hasBlankLine = boundaries
            .slice(1)
            .some((node, boundaryIndex) =>
              /\r?\n[\t ]*\r?\n/.test(
                sourceCode.text.slice(boundaries[boundaryIndex].range[1], node.range[0])
              )
            )

          if (hasBlankLine) {
            continue
          }

          context.report({
            node: current,
            messageId: 'separate',
            fix(fixer) {
              const trailingComments = comments.filter(
                comment => comment.loc.start.line === previous.loc.end.line
              )

              const anchor = trailingComments.at(-1) ?? previous

              const gap = sourceCode.text.slice(anchor.range[1], current.range[0])

              const newline = gap.indexOf('\n')

              const lineEnding = sourceCode.text.includes('\r\n') ? '\r\n' : '\n'

              const position = newline < 0 ? current.range[0] : anchor.range[1] + newline + 1

              return fixer.insertTextAfterRange(
                [position, position],
                newline < 0 ? lineEnding.repeat(2) : lineEnding
              )
            },
          })
        }
      },
    }
  },
})

export default hookSpacing
