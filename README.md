<div align="center">
    <a href="https://cv.xlsft.com" target="_blank" rel="noreferrer">
        <picture>
            <source media="(prefers-color-scheme: dark)" srcset="https://cv.xlsft.com/api/public/ru/dark/image.svg">
            <img src="https://cv.xlsft.com/api/public/ru/light/image.svg">
        </picture>
    </a>
</div>

## Локальная админка

Запустите `pnpm dev` и откройте [админку](http://127.0.0.1:3000/admin).
Войдите под учётной записью Clarity с ролью `admin` или `root`.
Nuxt проксирует `/content/` на адрес Clarity из `NUXT_PUBLIC_CLARITY_ENDPOINT`
или `clarity.config.ts`. По умолчанию это рабочая CMS. Изменения в редакторе
затрагивают продакшен. Для входа и редактора локальная база не нужна.

Заявки хранятся в PostgreSQL приложения отдельно от Clarity.
Для локальной базы задайте в `.env` переменную `CV_DEV_PASSWORD` (например, сгенерируйте значение через `openssl rand -hex 24`)
и `NUXT_DATABASE_URL=postgresql://cv:ПАРОЛЬ@127.0.0.1:55432/cv` с тем же паролем.
Запустите Docker и выполните `pnpm db:up` перед `pnpm dev`. Если у вас уже есть PostgreSQL, достаточно `NUXT_DATABASE_URL`.
При первом обращении приложение применит миграции и импортирует ранее сохранённые локальные заявки.
Без подключения к базе чат сохраняет заявки в локальном хранилище, а раздел Requests возвращает 503.

При деплое прокси авторизации обращается к Clarity по внутренней сети Docker.
