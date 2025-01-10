import React from "react";

// Types and Interfaces
interface TreeNode {
  id: string;
  type: "section" | "subsection";
  level: number;
  content: string;
  parentId: string | null;
}

interface TreeState {
  [key: string]: TreeNode & {
    children: string[];
  };
}

interface TreeContextType {
  registerChild: (id: string, nodeInfo: Omit<TreeNode, "children">) => void;
  unregisterChild: (id: string) => void;
  moveNode: (nodeId: string, newParentId: string) => void;
  treeState: TreeState;
}

interface RenderingStrategy {
  (content: string): Promise<string>;
}

interface RenderingStrategies {
  [key: string]: RenderingStrategy;
}

// interface RenderContextType {
//   addStrategy: (strategyName: string) => void;
//   removeStrategy: (strategyName: string) => void;
//   getStrategyResult: (strategyName: string) => string | null;
//   activeStrategies: string[];
// }

interface Document {
  id: string;
  title: string;
  content: string;
}

// Component Props Interfaces
interface SectionProps {
  id: string;
  content: string;
  level?: number;
}

interface DocumentSectionProps extends Document {
  renderedContent?: string;
  addStrategy: (strategyName: string) => void;
  removeStrategy: (strategyName: string) => void;
  activeStrategies: string[];
}

// Context Creation
const TreeContext = React.createContext<TreeContextType | null>(null);
// const RenderContext = React.createContext<RenderContextType | null>(null);

// HOC Types
type WithNestedTreeManipulation = <P extends object>(
  WrappedComponent: React.ComponentType<P & { treeState: TreeState }>,
) => React.FC<P>;

type WithCompositeRendering = <P extends object>(
  WrappedComponent: React.ComponentType<
    P & {
      renderedContent: string | null;
      addStrategy: (strategyName: string) => void;
      removeStrategy: (strategyName: string) => void;
      activeStrategies: string[];
    }
  >,
  strategies: RenderingStrategies,
) => React.FC<P>;

// Implementation
const renderingStrategies: RenderingStrategies = {
  markdown: async (content: string): Promise<string> => {
    return content
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>");
  },

  syntaxHighlight: async (content: string): Promise<string> => {
    return content.replace(
      /```(\w+)([\s\S]*?)```/g,
      (_, lang, code) => `<pre class="language-${lang}">${code}</pre>`,
    );
  },

  shortcodes: async (content: string): Promise<string> => {
    return content.replace(
      /\[\[(.*?)\]\]/g,
      (_, shortcode) => `<span class="shortcode">${shortcode}</span>`,
    );
  },

  responsiveImages: async (content: string): Promise<string> => {
    return content.replace(
      /!\[(.*?)\]\((.*?)\)/g,
      (_, alt, src) => `
        <picture>
          <source media="(min-width: 800px)" srcset="${src}-large.jpg">
          <source media="(min-width: 400px)" srcset="${src}-medium.jpg">
          <img src="${src}-small.jpg" alt="${alt}" loading="lazy">
        </picture>
      `,
    );
  },
};

const withNestedTreeManipulation: WithNestedTreeManipulation = (
  WrappedComponent,
) => {
  return function WithNestedTreeManipulationComponent(props) {
    const [treeState, setTreeState] = React.useState<TreeState>({});
    const treeRef = React.useRef(new Map<string, Omit<TreeNode, "children">>());

    const registerChild = React.useCallback(
      (id: string, nodeInfo: Omit<TreeNode, "children">) => {
        treeRef.current.set(id, nodeInfo);
        updateTreeState();
      },
      [],
    );

    const unregisterChild = React.useCallback((id: string) => {
      treeRef.current.delete(id);
      updateTreeState();
    }, []);

    const updateTreeState = React.useCallback(() => {
      const newState: TreeState = {};
      for (const [id, info] of treeRef.current.entries()) {
        newState[id] = {
          ...info,
          children: Array.from(treeRef.current.entries())
            .filter(([_, childInfo]) => childInfo.parentId === id)
            .map(([childId]) => childId),
        };
      }
      setTreeState(newState);
    }, []);

    const moveNode = React.useCallback(
      (nodeId: string, newParentId: string) => {
        const nodeInfo = treeRef.current.get(nodeId);
        if (nodeInfo) {
          treeRef.current.set(nodeId, {
            ...nodeInfo,
            parentId: newParentId,
          });
          updateTreeState();
        }
      },
      [updateTreeState],
    );

    const contextValue: TreeContextType = {
      registerChild,
      unregisterChild,
      moveNode,
      treeState,
    };

    return (
      <TreeContext.Provider value={contextValue}>
        <WrappedComponent {...props} treeState={treeState} />
      </TreeContext.Provider>
    );
  };
};

const withCompositeRendering: WithCompositeRendering = (
  WrappedComponent,
  strategies,
) => {
  return function WithCompositeRenderingComponent(props) {
    const [activeStrategies, setActiveStrategies] = React.useState<string[]>(
      [],
    );
    const [renderedContent, setRenderedContent] = React.useState<string | null>(
      null,
    );
    const strategyResults = React.useRef(new Map<string, string>());

    const applyStrategies = React.useCallback(
      async (content: string) => {
        let currentContent = content;

        for (const strategyName of activeStrategies) {
          const strategy = strategies[strategyName];
          if (strategy) {
            try {
              const result = await strategy(currentContent);
              strategyResults.current.set(strategyName, result);
              currentContent = result;
            } catch (error) {
              console.error(`Strategy ${strategyName} failed:`, error);
            }
          }
        }

        return currentContent;
      },
      [activeStrategies, strategies],
    );

    const addStrategy = React.useCallback((strategyName: string) => {
      setActiveStrategies((prev) => [...prev, strategyName]);
    }, []);

    const removeStrategy = React.useCallback((strategyName: string) => {
      setActiveStrategies((prev) =>
        prev.filter((name) => name !== strategyName),
      );
      strategyResults.current.delete(strategyName);
    }, []);

    const getStrategyResult = React.useCallback(
      (strategyName: string): string | null => {
        return strategyResults.current.get(strategyName) || null;
      },
      [],
    );

    React.useEffect(() => {
      if (props.content) {
        applyStrategies(props.content).then(setRenderedContent);
      }
    }, [props.content, activeStrategies, applyStrategies]);

    return (
      <WrappedComponent
        {...props}
        renderedContent={renderedContent}
        addStrategy={addStrategy}
        removeStrategy={removeStrategy}
        activeStrategies={activeStrategies}
      />
    );
  };
};

// Component Implementation
const Section: React.FC<SectionProps> = ({ id, content, level = 0 }) => {
  const context = React.useContext(TreeContext);

  if (!context) {
    throw new Error("Section must be used within a TreeContext");
  }

  const { registerChild, unregisterChild, moveNode, treeState } = context;

  React.useEffect(() => {
    registerChild(id, {
      type: "section",
      level,
      content,
      parentId: null,
    });

    return () => unregisterChild(id);
  }, [id, content, level, registerChild, unregisterChild]);

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData("text/plain", id);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const draggedId = e.dataTransfer.getData("text/plain");
    moveNode(draggedId, id);
  };

  const childSections = treeState[id]?.children?.map((childId) => (
    <Section
      key={childId}
      id={childId}
      content={treeState[childId].content}
      level={level + 1}
    />
  ));

  return (
    <div
      className="p-4 border rounded my-2"
      style={{ marginLeft: `${level * 20}px` }}
      draggable
      onDragStart={handleDragStart}
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
    >
      <div className="flex justify-between items-center">
        <h3 className="font-bold">Section {id}</h3>
        <span className="text-gray-500">Level: {level}</span>
      </div>
      <div className="my-2">{content}</div>
      {childSections}
    </div>
  );
};

// Main Document Editor Component
const DocumentEditor: React.FC = () => {
  const [documents, setDocuments] = React.useState<Document[]>([
    {
      id: "doc1",
      title: "Sample Document",
      content: `
# Main Section

**Bold text** and *italic text*

\`\`\`javascript
const example = "code block";
console.log(example);
\`\`\`

[[custom-shortcode]]

![Sample Image](https://example.com/image)
      `.trim(),
    },
  ]);

  return (
    <div className="p-4">
      {documents.map((doc) => (
        <DocumentSection key={doc.id} {...doc} />
      ))}
    </div>
  );
};

const DocumentSection = withCompositeRendering(
  withNestedTreeManipulation(
    ({
      id,
      title,
      content,
      renderedContent,
      addStrategy,
      removeStrategy,
      activeStrategies,
    }: DocumentSectionProps) => {
      const [isEditing, setIsEditing] = React.useState(false);
      const [localContent, setLocalContent] = React.useState(content);

      React.useEffect(() => {
        addStrategy("markdown");
        addStrategy("syntaxHighlight");
        addStrategy("shortcodes");
        addStrategy("responsiveImages");
      }, [addStrategy]);

      return (
        <div className="border rounded p-4 my-4">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">{title}</h2>
            <div className="space-x-2">
              {Object.keys(renderingStrategies).map((strategy) => (
                <label key={strategy} className="inline-flex items-center">
                  <input
                    type="checkbox"
                    checked={activeStrategies.includes(strategy)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        addStrategy(strategy);
                      } else {
                        removeStrategy(strategy);
                      }
                    }}
                  />
                  <span className="ml-2">{strategy}</span>
                </label>
              ))}
            </div>
          </div>

          {isEditing ? (
            <textarea
              className="w-full h-64 p-2 border rounded"
              value={localContent}
              onChange={(e) => setLocalContent(e.target.value)}
            />
          ) : (
            <div
              className="prose"
              dangerouslySetInnerHTML={{ __html: renderedContent || content }}
            />
          )}

          <button
            className="mt-4 px-4 py-2 bg-blue-500 text-white rounded"
            onClick={() => setIsEditing(!isEditing)}
          >
            {isEditing ? "Save" : "Edit"}
          </button>
        </div>
      );
    },
  ),
  renderingStrategies,
);

export default DocumentEditor;
