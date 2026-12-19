import { useState } from 'react';
import { Image, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useCommunity } from '../data/CommunityProvider';
import { can, isStaff, memberFor } from '../domain/access';
import { postTypes, type Post, type PostType, type Story } from '../domain/models';
import { storyIsValid } from '../domain/reducer';
import { useNav } from '../navigation';
import { pickPhoto } from '../repositories/media';
import { postDate } from '../utils/dates';
import { makeId, typeLabel } from '../utils/labels';
import { color, gutter, pressedStyle, ui } from '../theme';
import {
  Button,
  Choices,
  Confirm,
  Field,
  Icon,
  IconButton,
  Sheet,
  type IconName,
} from '../components/controls';
import { Avatar, Composer, Empty, Headline, MessageList, Page, SectionTitle } from '../components/layout';

const postIcon: Record<PostType, IconName> = {
  audio: 'headphones',
  video: 'play-circle',
  newsletter: 'book-open',
  workshop: 'music',
  photo: 'image',
  update: 'message-circle',
};
const hasLink = (type: PostType) => ['audio', 'video', 'newsletter'].includes(type);

function Photo({ value, alt }: { value: string; alt?: string }) {
  const { width } = useWindowDimensions();
  const height = (Math.min(width, 430) - 2 * gutter) / 1.5;
  return (
    <Image
      source={value === 'asset:rose' ? require('../../assets/rose.jpg') : { uri: value }}
      accessibilityLabel={alt}
      accessible={!!alt}
      resizeMode="cover"
      style={{ width: '100%', height, backgroundColor: color.paper, borderRadius: 5 }}
    />
  );
}

export function Feed() {
  const { me, data, t } = useCommunity();
  const { push } = useNav();
  const posts = [...data.posts].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.created - a.created);
  return (
    <Page>
      <Headline title={t('Feed', 'Muro')}>
        {can(me, 'canPostToFeed') && (
          <Button
            label={t('New post', 'Publicar')}
            icon="plus"
            compact
            onPress={() => push({ screen: 'postForm' })}
          />
        )}
      </Headline>
      {posts.map(post => (
        <Article key={post.id} post={post} />
      ))}
      {!posts.length && <Empty>{t('No community posts yet.', 'Aún no hay publicaciones.')}</Empty>}
    </Page>
  );
}

function Article({ post, detail = false }: { post: Post; detail?: boolean }) {
  const { me, data, lang, t, send, openLink } = useCommunity();
  const { push, back } = useNav();
  const [options, setOptions] = useState(false);
  const [removing, setRemoving] = useState(false);
  const removePost = () => {
    send({ type: 'removePost', id: post.id });
    if (detail) back();
  };
  const author = memberFor(data, post.authorId);
  const liked = post.reactions.includes(me.id);
  const id = post.id;
  return (
    <View style={[ui.section, ui.line, { gap: 12, paddingBottom: 9 }]}>
      <View style={ui.row}>
        <Avatar member={author} />
        <View style={[ui.flex, { gap: 1 }]}>
          <Text style={ui.label}>{author.name}</Text>
          <Text style={ui.small}>{postDate(post.created, lang)}</Text>
        </View>
        {!detail && can(me, 'canPostToFeed') && (
          <IconButton
            label={t('Post options', 'Opciones de publicación')}
            icon="more-horizontal"
            style={{ marginRight: -10 }}
            onPress={() => setOptions(true)}
          />
        )}
      </View>
      <View style={[ui.row, { marginTop: 5 }]}>
        <Text style={ui.eyebrow}>{typeLabel(post.type, t)}</Text>
        {post.pinned && (
          <View style={[ui.row, { gap: 4 }]}>
            <Icon name="bookmark" size={14} />
            <Text style={[ui.small, { color: color.navy }]}>{t('Pinned', 'Fijada')}</Text>
          </View>
        )}
      </View>
      <Text accessibilityRole="header" style={[ui.heading, { fontSize: 28, lineHeight: 34, marginTop: -5 }]}>
        {post.title}
      </Text>
      {post.type === 'photo' && post.photo && <Photo value={post.photo} alt={post.alt} />}
      <Text style={ui.body}>{post.body}</Text>
      {hasLink(post.type) && post.url && (
        <Pressable
          onPress={() => openLink(post.url!)}
          accessibilityRole="link"
          style={state => [
            ui.row,
            { backgroundColor: color.paper, padding: 16, gap: 13 },
            pressedStyle(state),
          ]}>
          <Icon name={postIcon[post.type]} size={26} />
          <View style={[ui.flex, { gap: 5 }]}>
            <Text style={ui.label}>{post.linkTitle || post.title}</Text>
            <Text style={ui.small}>{post.url.split('/')[2]}</Text>
          </View>
          <Icon name="external-link" size={16} />
        </Pressable>
      )}
      <View style={[ui.row, { gap: 24 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: liked }}
          accessibilityLabel={
            liked ? t('Remove reaction', 'Quitar reacción') : t('React with a heart', 'Me gusta')
          }
          onPress={() => send({ type: 'react', id })}
          style={state => [ui.row, { minHeight: 44, minWidth: 44, gap: 7 }, pressedStyle(state)]}>
          <Icon name="heart" tint={liked ? color.brick : color.muted} size={19} />
          <Text style={[ui.note, liked && { color: color.brick, fontWeight: '700' }]}>
            {post.reactions.length}
            {liked ? t(' · Liked', ' · Me gusta') : ''}
          </Text>
        </Pressable>
        {!detail && (
          <Button
            tone="text"
            compact
            icon="message-circle"
            label={
              post.comments.length +
              (post.comments.length === 1 ? t(' comment', ' comentario') : t(' comments', ' comentarios'))
            }
            onPress={() => push({ screen: 'comments', id })}
          />
        )}
      </View>
      <Sheet
        visible={options}
        onClose={() => {
          setOptions(false);
          setRemoving(false);
        }}
        title={
          removing ? t('Remove this post?', '¿Eliminar esta publicación?') : t('Post options', 'Opciones')
        }>
        {removing ? (
          <View style={{ paddingTop: 12, gap: 16 }}>
            <Text style={ui.body}>
              {t(
                'This also removes all comments on this post.',
                'También se eliminarán todos los comentarios.',
              )}
            </Text>
            <Button tone="dangerFill" label={t('Remove post', 'Eliminar publicación')} onPress={removePost} />
            <Button tone="text" label={t('Cancel', 'Cancelar')} onPress={() => setRemoving(false)} />
          </View>
        ) : (
          <>
            <Button
              tone="text"
              icon="edit-2"
              label={t('Edit post', 'Editar publicación')}
              onPress={() => {
                setOptions(false);
                push({ screen: 'postForm', id });
              }}
            />
            <Button
              tone="text"
              icon="bookmark"
              label={post.pinned ? t('Unpin post', 'Desfijar') : t('Pin post', 'Fijar publicación')}
              onPress={() => {
                setOptions(false);
                send({ type: 'pin', id });
              }}
            />
            {isStaff(me) && (
              <Button
                tone="danger"
                icon="trash-2"
                label={t('Remove post', 'Eliminar publicación')}
                onPress={() => setRemoving(true)}
              />
            )}
          </>
        )}
      </Sheet>
      {detail && isStaff(me) && (
        <Confirm
          title={t('Remove this post?', '¿Eliminar esta publicación?')}
          detail={t(
            'This removes the post and its comments from the feed.',
            'Se eliminará la publicación y sus comentarios del muro.',
          )}
          action={t('Remove post', 'Eliminar publicación')}
          trigger={open => (
            <Button
              tone="danger"
              label={t('Remove post', 'Eliminar publicación')}
              icon="trash-2"
              onPress={open}
            />
          )}
          onConfirm={removePost}
        />
      )}
    </View>
  );
}

export function Comments({ id }: { id: string }) {
  const { data, me, send, t } = useCommunity();
  const { back } = useNav();
  const post = data.posts.find(p => p.id === id);
  if (!post)
    return (
      <Page form>
        <Text style={ui.body}>{t('Post removed.', 'Publicación eliminada.')}</Text>
        <Button label={t('Back to feed', 'Volver al muro')} onPress={back} />
      </Page>
    );
  return (
    <Page>
      <Article post={post} detail />
      <SectionTitle title={t('Comments', 'Comentarios') + ' · ' + post.comments.length} />
      <MessageList
        messages={post.comments}
        moderate={isStaff(me)}
        remove={messageId => send({ type: 'removeComment', id, messageId })}
      />
      <Composer
        label={t('Add a comment', 'Añadir comentario')}
        post={text => send({ type: 'comment', id, messageId: makeId(), text })}
      />
    </Page>
  );
}

export function PostForm({ id }: { id?: string }) {
  const { data, me, send, t, notify } = useCommunity();
  const { back } = useNav();
  const post = data.posts.find(p => p.id === id);
  const [type, setType] = useState<PostType>(post?.type || 'update');
  const [title, setTitle] = useState(post?.title || '');
  const [body, setBody] = useState(post?.body || '');
  const [url, setUrl] = useState(post?.url || '');
  const [linkTitle, setLinkTitle] = useState(post?.linkTitle || '');
  const [photo, setPhoto] = useState(post?.photo);
  const [alt, setAlt] = useState(post?.alt || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!can(me, 'canPostToFeed')) return null;
  async function choosePhoto() {
    setError('');
    setBusy(true);
    try {
      const uri = await pickPhoto();
      if (uri) setPhoto(uri);
    } catch {
      setError(
        t('Unable to open that photo. Please try another.', 'No se pudo abrir la foto. Prueba con otra.'),
      );
    } finally {
      setBusy(false);
    }
  }
  function save() {
    const story: Story = {
      id: id || makeId(),
      type,
      title: title.trim(),
      body: body.trim(),
      url: hasLink(type) ? url.trim() : undefined,
      linkTitle: hasLink(type) ? linkTitle.trim() : undefined,
      photo: type === 'photo' ? photo : undefined,
      alt: type === 'photo' ? alt.trim() : undefined,
    };
    if (!story.title || !story.body)
      return setError(t('Enter a headline and a message.', 'Escribe el título y el mensaje.'));
    if (!storyIsValid(story))
      return setError(
        type === 'photo'
          ? t('Select a photo and describe it.', 'Elige una foto y descríbela.')
          : t('Enter a complete link, including https://', 'Escribe el enlace completo, incluido https://'),
      );
    send({ type: 'savePost', story });
    back();
    notify(
      post ? t('Post updated', 'Publicación actualizada') : t('Posted to the feed', 'Publicado en el muro'),
    );
  }
  return (
    <Page form>
      <Choices
        label={t('Post type', 'Tipo de publicación')}
        value={type}
        onChange={setType}
        options={postTypes.map(value => ({ value, label: typeLabel(value, t), icon: postIcon[value] }))}
      />
      <Field label={t('Headline', 'Título')} value={title} onChangeText={setTitle} maxLength={120} />
      <Field
        multiline
        label={t('Message', 'Mensaje')}
        value={body}
        onChangeText={setBody}
        style={{ minHeight: 132 }}
      />
      {hasLink(type) && (
        <>
          <Field
            label={t('Link', 'Enlace')}
            value={url}
            onChangeText={setUrl}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            placeholder="https://"
          />
          <Field
            label={t('Preview title', 'Título de vista previa')}
            value={linkTitle}
            onChangeText={setLinkTitle}
            placeholder={title}
          />
        </>
      )}
      {type === 'photo' && (
        <>
          {photo && <Photo value={photo} alt={alt} />}
          <Button
            icon="image"
            tone="outline"
            label={
              busy
                ? t('Preparing photo…', 'Preparando foto…')
                : photo
                  ? t('Change photo', 'Cambiar foto')
                  : t('Choose photo', 'Elegir foto')
            }
            disabled={busy}
            onPress={choosePhoto}
          />
          <Field label={t('Describe the photo', 'Describe la foto')} value={alt} onChangeText={setAlt} />
        </>
      )}
      {!!error && (
        <Text accessibilityRole="alert" style={ui.error}>
          {error}
        </Text>
      )}
      <Button
        disabled={busy}
        label={id ? t('Save changes', 'Guardar cambios') : t('Publish', 'Publicar')}
        onPress={save}
      />
      <Button label={t('Cancel', 'Cancelar')} tone="text" onPress={back} />
    </Page>
  );
}
