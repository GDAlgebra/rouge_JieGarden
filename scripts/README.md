## Excel 转 JSON

运行下面的命令会把仓库根目录下的 `界园藏品.xlsx` 转成 `界园藏品.json`：

```powershell
python scripts/extract_relics_json.py
```

输出会保留表头字段，并额外补充：

- `分类`：由分组标题行推断出的藏品分类
- `行号`：原始 Excel 中的数据行号
