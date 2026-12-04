const batchConfig = {
  "page": {
    "id": "batch-debug",
    "type": "management-list",
    "title": "批量调试",
    "breadcrumb": [
      "项目后台",
      "策略配置",
      "批量调试"
    ]
  },
  "toolbar": {
    "search": {
      "placeholder": "搜索任务、数据集或工作流",
      "fields": [
        "name",
        "dataset",
        "workflow"
      ]
    },
    "filters": [
      {
        "key": "status",
        "default": "",
        "options": [
          {
            "label": "全部状态",
            "value": ""
          },
          {
            "label": "排队中",
            "value": "排队中"
          },
          {
            "label": "评测中",
            "value": "评测中"
          },
          {
            "label": "已完成",
            "value": "已完成"
          },
          {
            "label": "已终止",
            "value": "已终止"
          }
        ]
      },
      {
        "key": "source",
        "default": "",
        "options": [
          {
            "label": "全部来源",
            "value": ""
          },
          {
            "label": "后台",
            "value": "后台"
          },
          {
            "label": "MCP",
            "value": "MCP"
          }
        ]
      }
    ],
    "primaryAction": {
      "label": "创建评测任务",
      "opens": "create-dialog"
    }
  },
  "table": {
    "rowKey": "id",
    "columns": [
      {
        "key": "name",
        "title": "任务名称"
      },
      {
        "key": "dataset",
        "title": "数据集"
      },
      {
        "key": "workflow",
        "title": "工作流"
      },
      {
        "key": "status",
        "title": "状态"
      },
      {
        "key": "progress",
        "title": "进度"
      },
      {
        "key": "rate",
        "title": "通过率"
      },
      {
        "key": "source",
        "title": "来源"
      },
      {
        "key": "created",
        "title": "创建时间"
      },
      {
        "key": "actions",
        "title": "操作"
      }
    ],
    "pagination": {
      "pageSize": 10
    },
    "rowActions": [
      {
        "key": "detail",
        "label": "详情",
        "opens": "detail"
      },
      {
        "key": "restart",
        "label": "重新测评"
      },
      {
        "key": "stop",
        "label": "终止",
        "opens": "confirm"
      }
    ]
  },
  "workflow": {
    "name": "英语自然拼读接待",
    "version": "V1.1.0"
  },
  "overlays": [
    {
      "id": "create-dialog",
      "type": "modal",
      "title": "创建评测任务",
      "fields": [
        {
          "key": "name",
          "label": "任务名称",
          "family": "text",
          "required": true,
          "maxCharacters": 100
        },
        {
          "key": "workflow",
          "label": "当前工作流",
          "family": "readonly"
        },
        {
          "key": "file",
          "label": "评测数据集",
          "family": "upload",
          "required": true,
          "acceptedFileTypes": [
            ".json"
          ]
        }
      ]
    },
    {
      "id": "detail",
      "type": "drawer",
      "title": "评测任务与数据集详情"
    },
    {
      "id": "confirm",
      "type": "modal",
      "title": "终止评测任务"
    }
  ],
  "feedback": {
    "messageTypes": [
      "success",
      "error",
      "info",
      "loading"
    ]
  }
};
