# Tencent Cloud Authentication

## Credentials for cloud APIs

Use a dedicated CAM sub-user for each product with access only to the actions and resources you need. Save each SecretId and SecretKey when creating the pair in [Access Management](https://console.cloud.tencent.com/cam/capi).

The bundled CLIs select one pair in this order.

1. Set both `TENCENT_CLOUD_<PRODUCT>_SECRET_ID` and `TENCENT_CLOUD_<PRODUCT>_SECRET_KEY` in the process environment.
2. Alternatively, set `TENCENT_CLOUD_ENV_FILE` to a file containing those product fields.
3. For local use, put one pair per file under `~/.config/acedatacloud/tencent-cloud/`. Use mode 0700 for the directory and 0600 for files. Use plain `NAME=value` lines. The loader reads only the requested fields without evaluating shell commands.
4. Without that directory or an explicit configuration, the [Tencent Cloud connector](https://studio.acedata.cloud/console/connectors) or a standalone shell can provide `TENCENTCLOUD_SECRET_ID` and `TENCENTCLOUD_SECRET_KEY`.

| Skill | Product | Local file |
|---|---|---|
| CLS search and alarms | CLS | `cls.env` |
| COS | COS | `cos.env` |
| DNSPod | DNSPOD | `dnspod.env` |
| EdgeOne | EDGEONE | `edgeone.env` |
| TKE | TKE | `tke.env` |

For example, `cls.env` contains only these two fields.

```dotenv
TENCENT_CLOUD_CLS_SECRET_ID=<CLS sub-user ID>
TENCENT_CLOUD_CLS_SECRET_KEY=<CLS sub-user key>
```

A missing or incomplete selected pair stops the command. The loader never reads generic `TENCENT_CLOUD_SECRET_*` variables. Keep credentials outside repositories. Use `TENCENTCLOUD_REGION` for regional services (default `ap-hongkong`).

## Common regions

| Region code | Location |
|---|---|
| `ap-hongkong` | Hong Kong, China |
| `ap-guangzhou` | Guangzhou |
| `ap-beijing` | Beijing |
| `ap-shanghai` | Shanghai |
| `ap-singapore` | Singapore |
| `ap-tokyo` | Tokyo |
| `eu-frankfurt` | Frankfurt |
| `na-siliconvalley` | Silicon Valley |
| `na-ashburn` | Ashburn (Virginia) |

Full list: [Tencent Cloud regions and AZs](https://www.tencentcloud.com/document/product/213/6091).

## Verifying credentials

Run a read-only command on a known authorized resource, such as a search on one log topic. A scoped account may be unable to list all resources or inspect CAM even when the resource query works.

## Dependencies

```bash
pip install tencentcloud-sdk-python
```

Service-specific add-ons used by individual skills:

```bash
pip install cos-python-sdk-v5      # tencentcloud-cos
pip install kubernetes              # tencentcloud-tke (kubeconfig handling)
```
