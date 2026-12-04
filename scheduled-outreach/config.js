const pageConfig = {
  "page": {
    "id": "scheduled-outreach",
    "type": "management-list",
    "title": "智能触达",
    "breadcrumb": [
      "猿辅导初中-金铭",
      "智能触达"
    ],
    "tabs": [
      "SOP 配置",
      "SOP 执行统计"
    ]
  },
  "toolbar": {
    "search": {
      "placeholder": "搜索SOP名称、描述、发送内容",
      "fields": [
        "name",
        "description",
        "rules"
      ],
      "debounce": 300
    },
    "primaryAction": {
      "label": "新建 SOP 内容",
      "opens": "editor"
    },
    "secondaryAction": {
      "label": "新增单次 SOP",
      "opens": "new-task"
    }
  },
  "table": {
    "rowKey": "id",
    "columns": [
      {
        "key": "name",
        "title": "SOP名称",
        "width": 16,
        "ellipsis": true,
        "type": "text"
      },
      {
        "key": "sopType",
        "title": "SOP类型",
        "width": 9,
        "ellipsis": false,
        "type": "text"
      },
      {
        "key": "trigger",
        "title": "触达类型",
        "width": 9,
        "ellipsis": false,
        "type": "text"
      },
      {
        "key": "description",
        "title": "描述",
        "width": 24,
        "ellipsis": true,
        "type": "text"
      },
      {
        "key": "status",
        "title": "状态",
        "width": 13,
        "ellipsis": false,
        "type": "switch"
      },
      {
        "key": "tasks",
        "title": "添加任务",
        "type": "actions",
        "width": 13
      },
      {
        "key": "actions",
        "title": "操作",
        "width": 16,
        "ellipsis": false,
        "type": "actions"
      }
    ],
    "rowActions": [
      {
        "key": "detail",
        "label": "详情",
        "opens": "detail",
        "destructive": false
      },
      {
        "key": "statistics",
        "label": "执行统计"
      },
      {
        "key": "edit",
        "label": "编辑",
        "opens": "editor",
        "destructive": false
      },
      {
        "key": "delete",
        "label": "删除",
        "opens": "delete",
        "destructive": true
      }
    ],
    "pagination": {
      "pageSize": 10
    }
  },
  "overlays": [
    {
      "id": "editor",
      "type": "drawer",
      "title": "SOP 配置",
      "fields": []
    },
    {
      "id": "detail",
      "type": "drawer",
      "title": "SOP 详情",
      "fields": []
    },
    {
      "id": "delete",
      "type": "modal",
      "title": "删除 SOP",
      "fields": []
    },
    {
      "id": "tasks",
      "type": "drawer",
      "title": "任务详情",
      "fields": []
    },
    {
      "id": "new-task",
      "type": "drawer",
      "title": "新增单次 SOP",
      "fields": []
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
